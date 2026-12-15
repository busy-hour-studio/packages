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

export interface ConnectConversationWsOptions {
  baseUrl?: string;
  conversationId: string;
  token: TokenProvider;
  since?: number;
  WebSocket?: WebSocketConstructor;
  createWebSocket?: WebSocketFactory;
  onOpen?: () => void;
  onClose?: (event: CloseEvent) => void;
  onError?: (error: Event | Error) => void;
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

export async function connectConversationWs(
  options: ConnectConversationWsOptions
): Promise<BusyHourSocket> {
  const token = await resolveToken(options.token);
  const url = toWsUrl(
    options.baseUrl ?? DEFAULT_BASE_URL,
    options.conversationId,
    options.since
  );
  const protocols = ["bearer", token];

  const socket = options.createWebSocket
    ? await options.createWebSocket(url, protocols)
    : new (options.WebSocket ?? globalThis.WebSocket)(url, protocols);
  const anyListeners = new Set<(frame: RealtimeEvent) => void>();
  const typedListeners = new Map<
    RealtimeEventType,
    Set<(frame: RealtimeEvent) => void>
  >();

  if (options.onEvent) {
    anyListeners.add(options.onEvent);
  }

  socket.addEventListener("open", () => {
    options.onOpen?.();
  });

  socket.addEventListener("close", (event) => {
    options.onClose?.(event as CloseEvent);
  });

  socket.addEventListener("error", (event) => {
    options.onError?.(event as Event | Error);
  });

  socket.addEventListener("message", (event) => {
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
      socket.close(code, reason);
    },
  };
}
