import { BusyHourError, toBusyHourError } from "./errors";
import type { paths } from "./generated/openapi";
import {
  type BusyHourSocket,
  connectConversationWs,
  type ConnectConversationWsOptions,
  resolveToken,
  type TokenProvider,
  type WebSocketConstructor,
  type WebSocketFactory,
} from "./ws";

export const DEFAULT_BUSYHOUR_BASE_URL = "https://api.busyhour.id";

export type FetchLike = (
  input: RequestInfo | URL,
  init?: RequestInit
) => Promise<Response>;

export interface BusyHourClientOptions {
  baseUrl?: string;
  apiKey?: string;
  token?: TokenProvider;
  fetch?: FetchLike;
  WebSocket?: WebSocketConstructor;
  createWebSocket?: WebSocketFactory;
  headers?: Record<string, string>;
}

export type HttpMethod = "get" | "post" | "put" | "patch" | "delete";

export type PathsWithMethod<M extends HttpMethod> = {
  [P in keyof paths]: paths[P][M] extends Record<string, unknown> ? P : never;
}[keyof paths];

type OperationOf<P extends keyof paths, M extends HttpMethod> = Exclude<
  paths[P][M],
  undefined
>;

type HasRequiredKey<T> = Record<string, never> extends T ? false : true;

type ParamsOf<Op> = Op extends { parameters: infer P } ? P : never;

type PathParamsOf<Op> =
  ParamsOf<Op> extends { path: infer PP }
    ? PP extends Record<string, string | number>
      ? PP
      : never
    : never;

type QueryParamsOf<Op> =
  ParamsOf<Op> extends { query?: infer Q }
    ? Exclude<Q, undefined> extends Record<string, unknown>
      ? Exclude<Q, undefined>
      : never
    : never;

type BodyOf<Op> = Op extends { requestBody?: infer RB }
  ? [NonNullable<RB>] extends [never]
    ? never
    : NonNullable<RB> extends { content: { "application/json": infer B } }
      ? B
      : never
  : never;

type SuccessStatus = 200 | 201 | 202 | 204;

type SuccessResponseOf<Op> = Op extends { responses: infer R }
  ? {
      [S in keyof R & SuccessStatus]: R[S] extends {
        content: { "application/json": infer D };
      }
        ? D
        : S extends 204
          ? undefined
          : never;
    }[keyof R & SuccessStatus]
  : unknown;

type RequestParams<Op> = ([PathParamsOf<Op>] extends [never]
  ? unknown
  : { path: PathParamsOf<Op> }) &
  ([QueryParamsOf<Op>] extends [never]
    ? unknown
    : HasRequiredKey<QueryParamsOf<Op>> extends true
      ? { query: QueryParamsOf<Op> }
      : { query?: QueryParamsOf<Op> });

export type RequestOptions<Op> = {
  headers?: Record<string, string>;
  signal?: AbortSignal;
} & ([keyof RequestParams<Op>] extends [never]
  ? { params?: never }
  : HasRequiredKey<RequestParams<Op>> extends true
    ? { params: RequestParams<Op> }
    : { params?: RequestParams<Op> }) &
  ([BodyOf<Op>] extends [never] ? { body?: never } : { body: BodyOf<Op> });

type MethodCall<M extends HttpMethod> = <P extends PathsWithMethod<M>>(
  path: P,
  ...args: HasRequiredKey<RequestOptions<OperationOf<P, M>>> extends true
    ? [options: RequestOptions<OperationOf<P, M>>]
    : [options?: RequestOptions<OperationOf<P, M>>]
) => Promise<SuccessResponseOf<OperationOf<P, M>>>;

export type ConnectSocketOptions = Omit<
  ConnectConversationWsOptions,
  "baseUrl" | "conversationId" | "token"
> & {
  token?: TokenProvider;
};

export interface BusyHourClient {
  readonly baseUrl: string;
  readonly GET: MethodCall<"get">;
  readonly POST: MethodCall<"post">;
  readonly PUT: MethodCall<"put">;
  readonly PATCH: MethodCall<"patch">;
  readonly DELETE: MethodCall<"delete">;
  readonly ws: {
    connect: (
      conversationId: string,
      options?: ConnectSocketOptions
    ) => Promise<BusyHourSocket>;
  };
}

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
