# @busyhour/calls

Opt-in voice/video call session, Cloudflare SFU relay, TURN credentials, WebRTC adapter, and `/v1/calls/{callId}/ws` heartbeat helper built on `@busyhour/client`.

## Quick start

```ts
import { createCallsClient, msUntilDeadline } from "@busyhour/calls";
import { createBusyHourClient } from "@busyhour/client";

const client = createBusyHourClient({ token: sessionJwt });
const calls = createCallsClient(client);

const { data: session } = await calls.startCall("conv_123", {
  media: "audio",
  sessionDescription: { type: "offer", sdp: localOfferSdp },
});

const remainingMs = msUntilDeadline(session.call.deadlineAt);
console.log("Call ends in ms:", remainingMs);

const ws = await calls.connectSocket(session.call.id, {
  token: sessionJwt,
  heartbeatMs: 20_000,
});

ws.on("participant.joined", (frame) => {
  console.log("Joined:", frame.userId);
});

ws.on("call.ended", (frame) => {
  console.log("Ended:", frame.reason);
});
```

## Custom WebRTC client (React Native, `werift`, etc.)

Pass `RTCPeerConnection` or an async `createPeerConnection(config)` factory to `createCallsClient(client, options)` or `calls.createPeerConnection(options)`:

```ts
const calls = createCallsClient(client, {
  RTCPeerConnection: CustomRTCPeerConnection,
});

// Fetches TURN credentials from /v1/calls/{callId}/turn automatically:
const peer = await calls.createPeerConnection({ callId: session.call.id });
```

## API

### `createCallsClient(client, options?)`

- `startCall(conversationId, body)` — `POST /v1/conversations/{conversationId}/calls` (`media: "audio" | "video"`, optional `sessionDescription`).
- `getActiveCall(conversationId)` — `GET /v1/conversations/{conversationId}/calls/active`.
- `joinCall(callId, body?)` — `POST /v1/calls/{callId}/join` (optional `sessionDescription`).
- `leaveCall(callId)` — `POST /v1/calls/{callId}/leave`.
- `declineCall(callId)` — `POST /v1/calls/{callId}/decline`.
- `endCall(callId)` — `POST /v1/calls/{callId}/end`.
- `addTracks(callId, body)` — `POST /v1/calls/{callId}/sfu/tracks` (`tracks`, optional `sessionDescription`, `autoDiscover`).
- `renegotiate(callId, body)` — `PUT /v1/calls/{callId}/sfu/renegotiate` (`sessionDescription`).
- `closeTracks(callId, body)` — `PUT /v1/calls/{callId}/sfu/tracks/close` (`tracks`, optional `sessionDescription`, `force`).
- `getTurnCredentials(callId, body?)` — `POST /v1/calls/{callId}/turn` (optional `ttlSeconds`).
- `createPeerConnection(options?)` — creates an `RtcPeerConnectionLike` (auto-fetching TURN `iceServers` when `callId` is provided). Accepts `RTCPeerConnection`, `createPeerConnection`, `iceServers`, `callId`, `ttlSeconds`.
- `connectSocket(callId, options)` — connects to `/v1/calls/{callId}/ws`.

### `connectCallWs(options)`

- `options.token` — session JWT string or async `() => string | Promise<string>`.
- `options.heartbeatMs` — `"ping"` interval in ms (default `20000`, `0` disables); `"pong"` auto-replies are ignored.
- `options.WebSocket` / `options.createWebSocket` — custom WebSocket constructor or factory.
- `socket.on(event, listener)` — typed listeners for `"participant.joined"`, `"participant.left"`, `"call.ended"`.
- `socket.onAny(listener)`, `socket.ping()`, `socket.close(code?, reason?)`.

### `msUntilDeadline(deadlineAt, nowMs?)`

Returns milliseconds remaining until `deadlineAt` (`0` if past, `null` if unset/invalid).
