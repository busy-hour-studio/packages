import type { BusyHourClient, paths } from "@busyhour/client";
import {
  type BusyHourCallSocket,
  connectCallWs,
  type ConnectCallWsOptions,
} from "./call-ws";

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

export type ConnectCallSocketOptions = Omit<
  ConnectCallWsOptions,
  "baseUrl" | "callId"
>;

export function msUntilDeadline(
  deadlineAt: string | null | undefined,
  nowMs: number = Date.now()
): number | null {
  if (!deadlineAt) return null;
  const parsed = Date.parse(deadlineAt);
  if (Number.isNaN(parsed)) return null;
  return Math.max(0, parsed - nowMs);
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
}

export function createCallsClient(client: BusyHourClient): BusyHourCallsHelper {
  return {
    startCall(conversationId, body) {
      return client.POST("/v1/conversations/{conversationId}/calls", {
        params: { path: { conversationId } },
        body,
      });
    },
    getActiveCall(conversationId) {
      return client.GET("/v1/conversations/{conversationId}/calls/active", {
        params: { path: { conversationId } },
      });
    },
    joinCall(callId, body = {}) {
      return client.POST("/v1/calls/{callId}/join", {
        params: { path: { callId } },
        body,
      });
    },
    leaveCall(callId) {
      return client.POST("/v1/calls/{callId}/leave", {
        params: { path: { callId } },
      });
    },
    declineCall(callId) {
      return client.POST("/v1/calls/{callId}/decline", {
        params: { path: { callId } },
      });
    },
    endCall(callId) {
      return client.POST("/v1/calls/{callId}/end", {
        params: { path: { callId } },
      });
    },
    addTracks(callId, body) {
      return client.POST("/v1/calls/{callId}/sfu/tracks", {
        params: { path: { callId } },
        body,
      });
    },
    renegotiate(callId, body) {
      return client.PUT("/v1/calls/{callId}/sfu/renegotiate", {
        params: { path: { callId } },
        body,
      });
    },
    closeTracks(callId, body) {
      return client.PUT("/v1/calls/{callId}/sfu/tracks/close", {
        params: { path: { callId } },
        body,
      });
    },
    getTurnCredentials(callId, body = {}) {
      return client.POST("/v1/calls/{callId}/turn", {
        params: { path: { callId } },
        body,
      });
    },
    connectSocket(callId, options) {
      return connectCallWs({
        ...options,
        baseUrl: client.baseUrl,
        callId,
      });
    },
  };
}
