# @busyhour/calls

Opt-in voice/video call session, Cloudflare SFU relay, TURN credentials, and `/v1/calls/{callId}/ws` heartbeat helper built on `@busyhour/client`.

## Usage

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

ws.on("call.ended", (frame) => {
  console.log("Ended:", frame.reason);
});
```
