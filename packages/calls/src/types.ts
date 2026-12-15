import type {
  BusyHourClient,
  CallRealtimeEvent,
  paths,
  TokenProvider,
  WebSocketConstructor,
  WebSocketFactory,
} from "@busyhour/client";

type JsonBody<
  P extends keyof paths,
  M extends "post" | "put",
> = paths[P][M] extends {
  requestBody: { content: { "application/json": infer B } };
}
  ? B
  : never;

export type StartCallInput = JsonBody<
  "/v1/conversations/{conversationId}/calls",
  "post"
>;
export type JoinCallInput = JsonBody<"/v1/calls/{callId}/join", "post">;
export type AddCallTracksInput = JsonBody<
  "/v1/calls/{callId}/sfu/tracks",
  "post"
>;
export type RenegotiateCallInput = JsonBody<
  "/v1/calls/{callId}/sfu/renegotiate",
  "put"
>;
export type CloseCallTracksInput = JsonBody<
  "/v1/calls/{callId}/sfu/tracks/close",
  "put"
>;
export type TurnCredentialsInput = JsonBody<"/v1/calls/{callId}/turn", "post">;

// ── Call WebSocket ──────────────────────────────────────────────────────────

export type CallRealtimeEventType = CallRealtimeEvent["event"];

export type CallRealtimeEventFor<E extends CallRealtimeEventType> = Extract<
  CallRealtimeEvent,
  { event: E }
>;

export interface ConnectCallWsOptions {
  baseUrl?: string;
  callId: string;
  token: TokenProvider;
  /** Interval in ms between `"ping"` heartbeat frames (default `20_000`, `0` disables). */
  heartbeatMs?: number;
  WebSocket?: WebSocketConstructor;
  createWebSocket?: WebSocketFactory;
  onOpen?: () => void;
  onClose?: (event: CloseEvent) => void;
  onError?: (error: Event | Error) => void;
  onEvent?: (event: CallRealtimeEvent) => void;
}

export interface BusyHourCallSocket {
  readonly readyState: number;
  ping: () => void;
  on: <E extends CallRealtimeEventType>(
    event: E,
    listener: (frame: CallRealtimeEventFor<E>) => void
  ) => () => void;
  onAny: (listener: (frame: CallRealtimeEvent) => void) => () => void;
  close: (code?: number, reason?: string) => void;
}

export type ConnectCallSocketOptions = Omit<
  ConnectCallWsOptions,
  "baseUrl" | "callId"
>;

// ── WebRTC ──────────────────────────────────────────────────────────────────

export interface RtcSessionDescriptionLike {
  type: "offer" | "answer" | "pranswer" | "rollback";
  sdp?: string;
}

export interface RtcIceServerLike {
  urls: string | string[];
  username?: string;
  credential?: string;
}

export interface RtcConfigurationLike {
  iceServers?: RtcIceServerLike[];
}

export interface RtcPeerConnectionLike {
  readonly localDescription: RtcSessionDescriptionLike | null;
  createOffer(): Promise<RtcSessionDescriptionLike>;
  createAnswer(): Promise<RtcSessionDescriptionLike>;
  setLocalDescription(description: RtcSessionDescriptionLike): Promise<void>;
  setRemoteDescription(description: RtcSessionDescriptionLike): Promise<void>;
  close(): void;
}

export type RtcPeerConnectionConstructor = new (
  configuration?: RtcConfigurationLike
) => RtcPeerConnectionLike;

export type RtcPeerConnectionFactory = (
  configuration?: RtcConfigurationLike
) => RtcPeerConnectionLike | Promise<RtcPeerConnectionLike>;

export interface CreateRtcPeerOptions {
  iceServers?: RtcIceServerLike[];
  RTCPeerConnection?: RtcPeerConnectionConstructor;
  createPeerConnection?: RtcPeerConnectionFactory;
}

// ── Calls Client ────────────────────────────────────────────────────────────

export interface CallsClientOptions {
  RTCPeerConnection?: RtcPeerConnectionConstructor;
  createPeerConnection?: RtcPeerConnectionFactory;
}

export interface CreateCallPeerOptions {
  /** Call ID to fetch TURN ICE servers from `/v1/calls/{callId}/turn`. */
  callId?: string;
  ttlSeconds?: number;
  iceServers?: RtcIceServerLike[];
  RTCPeerConnection?: RtcPeerConnectionConstructor;
  createPeerConnection?: RtcPeerConnectionFactory;
}

export interface BusyHourCallsHelper {
  startCall: (
    conversationId: string,
    body: StartCallInput
  ) => ReturnType<BusyHourClient["POST"]> extends never
    ? never
    : Promise<
        paths["/v1/conversations/{conversationId}/calls"]["post"]["responses"]["201"]["content"]["application/json"]
      >;
  getActiveCall: (
    conversationId: string
  ) => Promise<
    paths["/v1/conversations/{conversationId}/calls/active"]["get"]["responses"]["200"]["content"]["application/json"]
  >;
  joinCall: (
    callId: string,
    body?: JoinCallInput
  ) => Promise<
    paths["/v1/calls/{callId}/join"]["post"]["responses"]["200"]["content"]["application/json"]
  >;
  leaveCall: (
    callId: string
  ) => Promise<
    paths["/v1/calls/{callId}/leave"]["post"]["responses"]["200"]["content"]["application/json"]
  >;
  declineCall: (
    callId: string
  ) => Promise<
    paths["/v1/calls/{callId}/decline"]["post"]["responses"]["200"]["content"]["application/json"]
  >;
  endCall: (
    callId: string
  ) => Promise<
    paths["/v1/calls/{callId}/end"]["post"]["responses"]["200"]["content"]["application/json"]
  >;
  addTracks: (
    callId: string,
    body: AddCallTracksInput
  ) => Promise<
    paths["/v1/calls/{callId}/sfu/tracks"]["post"]["responses"]["200"]["content"]["application/json"]
  >;
  renegotiate: (
    callId: string,
    body: RenegotiateCallInput
  ) => Promise<
    paths["/v1/calls/{callId}/sfu/renegotiate"]["put"]["responses"]["200"]["content"]["application/json"]
  >;
  closeTracks: (
    callId: string,
    body: CloseCallTracksInput
  ) => Promise<
    paths["/v1/calls/{callId}/sfu/tracks/close"]["put"]["responses"]["200"]["content"]["application/json"]
  >;
  getTurnCredentials: (
    callId: string,
    body?: TurnCredentialsInput
  ) => Promise<
    paths["/v1/calls/{callId}/turn"]["post"]["responses"]["200"]["content"]["application/json"]
  >;
  connectSocket: (
    callId: string,
    options: ConnectCallSocketOptions
  ) => Promise<BusyHourCallSocket>;
  createPeerConnection: (
    options?: CreateCallPeerOptions
  ) => Promise<RtcPeerConnectionLike>;
}
