# @busyhour/client

Typed TypeScript REST and WebSocket client for the BusyHour API, generated directly from `/v1/openapi.json` and `/v1/ws.json`.

## Usage

```ts
import { createBusyHourClient, isBusyHourError } from "@busyhour/client";

// Server-side (API key)
const server = createBusyHourClient({
  apiKey: process.env.BUSYHOUR_API_KEY,
});

const session = await server.POST("/v1/sessions", {
  body: {
    projectId: "proj_123",
    externalId: "user_123",
    displayName: "Ada",
  },
});

// End-user (session JWT)
const client = createBusyHourClient({
  token: session.data.token,
});

const messages = await client.GET(
  "/v1/conversations/{conversationId}/messages",
  {
    params: {
      path: { conversationId: "conv_123" },
      query: { limit: 20 },
    },
  }
);

const socket = await client.ws.connect("conv_123");
socket.on("message.created", (frame) => {
  console.log(frame.payload.message.body);
});
socket.send({ event: "typing.start" });
```

## Regenerating types

```sh
bun run codegen
```
