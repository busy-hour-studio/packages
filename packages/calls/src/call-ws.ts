import {
  type CallRealtimeEvent,
  DEFAULT_BUSYHOUR_BASE_URL,
  type WebSocketLike,
} from "@busyhour/client";
import type {
  BusyHourCallSocket,
  CallRealtimeEventType,
  ConnectCallWsOptions,
} from "./types";

const DEFAULT_HEARTBEAT_MS = 20_000;

function toCallWsUrl(baseUrl: string, callId: string): string {
  const url = new URL(`/v1/calls/${encodeURIComponent(callId)}/ws`, baseUrl);
  url.protocol = url.protocol === "http:" ? "ws:" : "wss:";
  return url.toString();
}

export async function connectCallWs(
  options: ConnectCallWsOptions
): Promise<BusyHourCallSocket> {
  const token =
    typeof options.token === "function" ? await options.token() : options.token;
  const url = toCallWsUrl(
    options.baseUrl ?? DEFAULT_BUSYHOUR_BASE_URL,
    options.callId
  );
  const protocols = ["bearer", token];

  const socket: WebSocketLike = options.createWebSocket
    ? await options.createWebSocket(url, protocols)
    : new (options.WebSocket ?? globalThis.WebSocket)(url, protocols);

  const anyListeners = new Set<(frame: CallRealtimeEvent) => void>();
  const typedListeners = new Map<
    CallRealtimeEventType,
    Set<(frame: CallRealtimeEvent) => void>
  >();

  if (options.onEvent) {
    anyListeners.add(options.onEvent);
  }

  const heartbeatMs = options.heartbeatMs ?? DEFAULT_HEARTBEAT_MS;
  let heartbeatTimer: ReturnType<typeof setInterval> | undefined;

  function stopHeartbeat(): void {
    if (heartbeatTimer !== undefined) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = undefined;
    }
  }

  socket.addEventListener("open", () => {
    if (heartbeatMs > 0) {
      stopHeartbeat();
      heartbeatTimer = setInterval(() => {
        if (socket.readyState === 1) {
          socket.send("ping");
        }
      }, heartbeatMs);
    }
    options.onOpen?.();
  });

  socket.addEventListener("close", (event) => {
    stopHeartbeat();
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
    if (typeof data !== "string" || data === "pong") return;

    let parsed: CallRealtimeEvent;
    try {
      parsed = JSON.parse(data) as CallRealtimeEvent;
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
    ping() {
      socket.send("ping");
    },
    on(event, listener) {
      let listeners = typedListeners.get(event);
      if (!listeners) {
        listeners = new Set();
        typedListeners.set(event, listeners);
      }
      const wrapped = listener as (frame: CallRealtimeEvent) => void;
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
      stopHeartbeat();
      socket.close(code, reason);
    },
  };
}
