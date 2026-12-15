import type { BusyHourClient } from "@busyhour/client";
import { connectCallWs } from "./call-ws";
import { createRtcPeerConnection } from "./rtc";
import type { BusyHourCallsHelper, CallsClientOptions } from "./types";

export function msUntilDeadline(
  deadlineAt: string | null | undefined,
  nowMs: number = Date.now()
): number | null {
  if (!deadlineAt) return null;
  const parsed = Date.parse(deadlineAt);
  if (Number.isNaN(parsed)) return null;
  return Math.max(0, parsed - nowMs);
}

export function createCallsClient(
  client: BusyHourClient,
  defaults: CallsClientOptions = {}
): BusyHourCallsHelper {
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
    async createPeerConnection(peerOptions = {}) {
      let iceServers = peerOptions.iceServers;
      if (!iceServers && peerOptions.callId) {
        const turn = await this.getTurnCredentials(
          peerOptions.callId,
          peerOptions.ttlSeconds !== undefined
            ? { ttlSeconds: peerOptions.ttlSeconds }
            : {}
        );
        iceServers = turn.data.iceServers;
      }

      return createRtcPeerConnection({
        iceServers,
        RTCPeerConnection:
          peerOptions.RTCPeerConnection ?? defaults.RTCPeerConnection,
        createPeerConnection:
          peerOptions.createPeerConnection ?? defaults.createPeerConnection,
      });
    },
  };
}
