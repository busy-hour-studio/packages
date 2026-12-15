import type {
  CreateRtcPeerOptions,
  RtcConfigurationLike,
  RtcPeerConnectionConstructor,
  RtcPeerConnectionLike,
} from "./types";

export async function createRtcPeerConnection(
  options: CreateRtcPeerOptions = {}
): Promise<RtcPeerConnectionLike> {
  const config: RtcConfigurationLike | undefined = options.iceServers
    ? { iceServers: options.iceServers }
    : undefined;

  if (options.createPeerConnection) {
    return options.createPeerConnection(config);
  }

  const PeerCtor =
    options.RTCPeerConnection ??
    (globalThis as { RTCPeerConnection?: RtcPeerConnectionConstructor })
      .RTCPeerConnection;

  if (!PeerCtor) {
    throw new Error(
      "RTCPeerConnection is unavailable; pass RTCPeerConnection or createPeerConnection"
    );
  }

  return new PeerCtor(config);
}
