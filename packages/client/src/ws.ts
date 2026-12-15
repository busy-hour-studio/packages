import type { RealtimeClientMessage, RealtimeEvent } from "./generated/ws";

export type TokenProvider = string | (() => string | Promise<string>);

export interface WebSocketLike {
  readonly readyState: number;
  send(data: string): void;
  close(code?: number, reason?: string): void;
  addEventListener(
    type: "open" | "close" | "error" | "message",
    listener: (event: unknown) => void
  ): void;
}

export type WebSocketConstructor = new (
  url: string,
  protocols?: string | string[]
) => WebSocketLike;

export type WebSocketFactory = (
  url: string,
  protocols: string[]
) => WebSocketLike | Promise<WebSocketLike>;

export interface WebSocketReconnectOptions {
  enabled?: boolean;
  /** Maximum reconnect attempts before giving up (default `Infinity`). */
  maxRetries?: number;
  /** Initial backoff delay in ms (default `500`). */
  baseDelayMs?: number;
  /** Maximum backoff delay in ms (default `30_000`). */
  maxDelayMs?: number;
}

export interface ConnectConversationWsOptions {
  baseUrl?: string;
  conversationId: string;
  token: TokenProvider;
  since?: number;
  WebSocket?: WebSocketConstructor;
  createWebSocket?: WebSocketFactory;
  /** Opt-in auto-reconnect with exponential backoff + `?since=` gap replay. */
  reconnect?: boolean | WebSocketReconnectOptions;
  onOpen?: () => void;
  onClose?: (event: CloseEvent) => void;
  onError?: (error: Event | Error) => void;
  onReconnect?: (attempt: number, since: number | undefined) => void;
  onEvent?: (event: RealtimeEvent) => void;
}

export type RealtimeEventType = RealtimeEvent["event"];

export type RealtimeEventFor<E extends RealtimeEventType> = Extract<
  RealtimeEvent,
  { event: E }
>;

export interface BusyHourSocket {
  readonly readyState: number;
  send: (frame: RealtimeClientMessage) => void;
  on: <E extends RealtimeEventType>(
    event: E,
    listener: (frame: RealtimeEventFor<E>) => void
  ) => () => void;
  onAny: (listener: (frame: RealtimeEvent) => void) => () => void;
  close: (code?: number, reason?: string) => void;
}

const DEFAULT_BASE_URL = "https://api.busyhour.id";
const DEFAULT_BASE_DELAY_MS = 500;
const DEFAULT_MAX_DELAY_MS = 30_000;

function toWsUrl(
  baseUrl: string,
  conversationId: string,
  since: number | undefined
): string {
  const url = new URL(
    `/v1/conversations/${encodeURIComponent(conversationId)}/ws`,
    baseUrl
  );
  url.protocol = url.protocol === "http:" ? "ws:" : "wss:";
  if (since !== undefined) {
    url.searchParams.set("since", String(since));
  }
  return url.toString();
}

export async function resolveToken(provider: TokenProvider): Promise<string> {
  return typeof provider === "function" ? provider() : provider;
}

function normalizeReconnect(
  reconnect: boolean | WebSocketReconnectOptions | undefined
): Required<WebSocketReconnectOptions> {
  if (reconnect === true) {
    return {
      enabled: true,
      maxRetries: Infinity,
      baseDelayMs: DEFAULT_BASE_DELAY_MS,
      maxDelayMs: DEFAULT_MAX_DELAY_MS,
    };
  }
  if (!reconnect || reconnect.enabled === false) {
    return {
      enabled: false,
      maxRetries: 0,
      baseDelayMs: DEFAULT_BASE_DELAY_MS,
      maxDelayMs: DEFAULT_MAX_DELAY_MS,
    };
  }
  return {
    enabled: true,
    maxRetries: reconnect.maxRetries ?? Infinity,
    baseDelayMs: reconnect.baseDelayMs ?? DEFAULT_BASE_DELAY_MS,
    maxDelayMs: reconnect.maxDelayMs ?? DEFAULT_MAX_DELAY_MS,
  };
}

export async function connectConversationWs(
  options: ConnectConversationWsOptions
): Promise<BusyHourSocket> {
  const baseUrl = options.baseUrl ?? DEFAULT_BASE_URL;
  const reconnectConfig = normalizeReconnect(options.reconnect);
  const anyListeners = new Set<(frame: RealtimeEvent) => void>();
  const typedListeners = new Map<
    RealtimeEventType,
    Set<(frame: RealtimeEvent) => void>
  >();

  if (options.onEvent) {
    anyListeners.add(options.onEvent);
  }

  let lastSequence = options.since;
  let closedByUser = false;
  let retryAttempt = 0;
  let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
  let socket: WebSocketLike;

  async function openSocket(since: number | undefined): Promise<WebSocketLike> {
    const token = await resolveToken(options.token);
    const url = toWsUrl(baseUrl, options.conversationId, since);
    const protocols = ["bearer", token];

    const ws = options.createWebSocket
      ? await options.createWebSocket(url, protocols)
      : new (options.WebSocket ?? globalThis.WebSocket)(url, protocols);

    ws.addEventListener("open", () => {
      retryAttempt = 0;
      options.onOpen?.();
    });

    ws.addEventListener("error", (event) => {
      options.onError?.(event as Event | Error);
    });

    ws.addEventListener("message", (event) => {
      const data =
        event !== null && typeof event === "object" && "data" in event
          ? event.data
          : undefined;
      if (typeof data !== "string") return;

      let parsed: RealtimeEvent;
      try {
        parsed = JSON.parse(data) as RealtimeEvent;
      } catch (err) {
        options.onError?.(
          err instanceof Error ? err : new Error("Invalid JSON WebSocket frame")
        );
        return;
      }

      if (
        typeof parsed.sequence === "number" &&
        (lastSequence === undefined || parsed.sequence > lastSequence)
      ) {
        lastSequence = parsed.sequence;
      }

      for (const listener of anyListeners) {
        listener(parsed);
      }

      const listeners = typedListeners.get(parsed.event);
      if (listeners) {
        for (const listener of listeners) {
          listener(parsed);
        }
      }
    });

    ws.addEventListener("close", (event) => {
      options.onClose?.(event as CloseEvent);

      if (
        closedByUser ||
        !reconnectConfig.enabled ||
        retryAttempt >= reconnectConfig.maxRetries
      ) {
        return;
      }

      retryAttempt += 1;
      const delay = Math.min(
        reconnectConfig.baseDelayMs * 2 ** (retryAttempt - 1),
        reconnectConfig.maxDelayMs
      );
      const attempt = retryAttempt;

      reconnectTimer = setTimeout(() => {
        reconnectTimer = undefined;
        if (closedByUser) return;
        options.onReconnect?.(attempt, lastSequence);
        void openSocket(lastSequence)
          .then((nextSocket) => {
            socket = nextSocket;
          })
          .catch((err: unknown) => {
            options.onError?.(
              err instanceof Error
                ? err
                : new Error("WebSocket reconnect failed")
            );
          });
      }, delay);
    });

    return ws;
  }

  socket = await openSocket(lastSequence);

  return {
    get readyState() {
      return socket.readyState;
    },
    send(frame) {
      socket.send(JSON.stringify(frame));
    },
    on(event, listener) {
      let listeners = typedListeners.get(event);
      if (!listeners) {
        listeners = new Set();
        typedListeners.set(event, listeners);
      }
      const wrapped = listener as (frame: RealtimeEvent) => void;
      listeners.add(wrapped);
      return () => {
        listeners.delete(wrapped);
      };
    },
    onAny(listener) {
      anyListeners.add(listener);
      return () => {
        anyListeners.delete(listener);
      };
    },
    close(code, reason) {
      closedByUser = true;
      if (reconnectTimer !== undefined) {
        clearTimeout(reconnectTimer);
        reconnectTimer = undefined;
      }
      socket.close(code, reason);
    },
  };
}
