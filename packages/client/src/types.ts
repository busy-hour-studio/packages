import type { paths } from "./generated/openapi";
import type { RealtimeClientMessage, RealtimeEvent } from "./generated/ws";

// ── Auth & Transport ────────────────────────────────────────────────────────

export type TokenProvider = string | (() => string | Promise<string>);

export type FetchLike = (
  input: RequestInfo | URL,
  init?: RequestInit
) => Promise<Response>;

// ── WebSocket ───────────────────────────────────────────────────────────────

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

// ── HTTP Client ─────────────────────────────────────────────────────────────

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

export type OperationOf<P extends keyof paths, M extends HttpMethod> = Exclude<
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

export type SuccessResponseOf<Op> = Op extends { responses: infer R }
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

export type MethodCall<M extends HttpMethod> = <P extends PathsWithMethod<M>>(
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

// ── Pagination & Webhooks ───────────────────────────────────────────────────

export interface CursorPage<T, C extends string | number = string> {
  data: T[];
  meta: {
    nextCursor: C | null;
    hasMore: boolean;
  };
}

export interface ParsedWebhookSignature {
  timestamp: number;
  v1: string;
}

export interface VerifyWebhookSignatureInput {
  /** Raw request body (unparsed string or bytes, exactly as received). */
  payload: string | Uint8Array;
  /** Value of the `x-busyhour-signature` header (`t=<unix>,v1=<hex>`). */
  signature: string;
  /** Endpoint signing secret (`whsec_...`). */
  secret: string;
  /** Max allowed age in seconds (default `300`). Set `0` to disable age check. */
  toleranceSeconds?: number;
  /** Override current time in Unix seconds (for deterministic tests). */
  nowSeconds?: number;
}
