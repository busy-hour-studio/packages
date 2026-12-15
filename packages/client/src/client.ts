import { BusyHourError, toBusyHourError } from "./errors";
import type {
  BusyHourClient,
  BusyHourClientOptions,
  HttpMethod,
  MethodCall,
} from "./types";
import { connectConversationWs, resolveToken } from "./ws";

export const DEFAULT_BUSYHOUR_BASE_URL = "https://api.busyhour.id";

function buildUrl(
  baseUrl: string,
  pathTemplate: string,
  params?: {
    path?: Record<string, string | number>;
    query?: Record<string, unknown>;
  }
): string {
  const resolvedPath = params?.path
    ? pathTemplate.replace(/\{([^}]+)\}/g, (_, key: string) => {
        const value = params.path?.[key];
        if (value === undefined) {
          throw new Error(`Missing path parameter: ${key}`);
        }
        return encodeURIComponent(String(value));
      })
    : pathTemplate;

  const url = new URL(resolvedPath, baseUrl);

  if (params?.query) {
    for (const [key, value] of Object.entries(params.query)) {
      if (value !== undefined) {
        url.searchParams.set(
          key,
          typeof value === "string" ||
            typeof value === "number" ||
            typeof value === "boolean"
            ? String(value)
            : JSON.stringify(value)
        );
      }
    }
  }

  return url.toString();
}

export function createBusyHourClient(
  options: BusyHourClientOptions = {}
): BusyHourClient {
  const baseUrl = options.baseUrl ?? DEFAULT_BUSYHOUR_BASE_URL;
  const fetchImpl = options.fetch ?? globalThis.fetch;

  async function request<T>(
    method: Uppercase<HttpMethod>,
    path: string,
    reqOptions?: {
      params?: {
        path?: Record<string, string | number>;
        query?: Record<string, unknown>;
      };
      body?: unknown;
      headers?: Record<string, string>;
      signal?: AbortSignal;
    }
  ): Promise<T> {
    const headers = new Headers(options.headers);
    if (reqOptions?.headers) {
      for (const [key, value] of Object.entries(reqOptions.headers)) {
        headers.set(key, value);
      }
    }

    if (options.apiKey && !headers.has("x-api-key")) {
      headers.set("x-api-key", options.apiKey);
    }

    if (options.token && !headers.has("authorization")) {
      const jwt = await resolveToken(options.token);
      if (jwt) {
        headers.set("authorization", `Bearer ${jwt}`);
      }
    }

    let body: string | undefined;
    if (reqOptions?.body !== undefined) {
      if (!headers.has("content-type")) {
        headers.set("content-type", "application/json");
      }
      body = JSON.stringify(reqOptions.body);
    }

    const url = buildUrl(baseUrl, path, reqOptions?.params);

    let response: Response;
    try {
      response = await fetchImpl(url, {
        method,
        headers,
        body,
        signal: reqOptions?.signal,
      });
    } catch (err) {
      throw new BusyHourError(
        "NETWORK_ERROR",
        err instanceof Error ? err.message : "Network request failed",
        0,
        { cause: err }
      );
    }

    if (response.status === 204) {
      return undefined as T;
    }

    const text = await response.text();
    const parsed: unknown = text.length > 0 ? JSON.parse(text) : undefined;

    if (!response.ok) {
      throw toBusyHourError(parsed, response.status);
    }

    return parsed as T;
  }

  function makeMethod<M extends HttpMethod>(
    method: Uppercase<M>
  ): MethodCall<M> {
    return ((path: string, reqOptions?: Parameters<typeof request>[2]) =>
      request(method, path, reqOptions)) as MethodCall<M>;
  }

  return {
    baseUrl,
    GET: makeMethod("GET"),
    POST: makeMethod("POST"),
    PUT: makeMethod("PUT"),
    PATCH: makeMethod("PATCH"),
    DELETE: makeMethod("DELETE"),
    ws: {
      async connect(conversationId, wsOptions = {}) {
        const token = wsOptions.token ?? options.token;
        if (!token) {
          throw new Error(
            "BusyHour WebSocket connection requires a session token"
          );
        }

        return connectConversationWs({
          ...wsOptions,
          baseUrl,
          conversationId,
          token,
          WebSocket: wsOptions.WebSocket ?? options.WebSocket,
          createWebSocket: wsOptions.createWebSocket ?? options.createWebSocket,
        });
      },
    },
  };
}
