# @busyhour/client

Zero-dependency typed TypeScript REST and WebSocket client for the BusyHour API, generated directly from `/v1/openapi.json` and `/v1/ws.json`.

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
  token: session.data.token, // or async () => refreshToken()
});

try {
  const messages = await client.GET(
    "/v1/conversations/{conversationId}/messages",
    {
      params: {
        path: { conversationId: "conv_123" },
        query: { limit: 20 },
      },
    }
  );
  console.log(messages.data);
} catch (err) {
  if (isBusyHourError(err)) {
    console.error(err.code, err.status, err.message);
  }
}
```

## WebSockets

Connects using `Sec-WebSocket-Protocol: ["bearer", token]` with typed `on(event, ...)` / `onAny(...)` listeners and typed `send(...)` frames.

```ts
const socket = await client.ws.connect("conv_123", {
  since: 42,
  reconnect: {
    maxRetries: 10,
    baseDelayMs: 500,
    maxDelayMs: 30_000,
  },
  onReconnect: (attempt, since) => {
    console.log(`reconnecting #${attempt} from sequence ${since}`);
  },
});

socket.on("message.created", (frame) => {
  console.log(frame.payload.message.body);
});

socket.send({ event: "typing.start" });
```

### Custom WebSocket client (React Native, `ws`, etc.)

Pass a `WebSocket` constructor or an async `createWebSocket(url, protocols)` factory on `createBusyHourClient(...)` or `client.ws.connect(...)`:

```ts
const client = createBusyHourClient({
  token: session.data.token,
  createWebSocket: (url, protocols) => new CustomWebSocket(url, protocols),
});
```

## Pagination

```ts
import { paginate, paginateItems } from "@busyhour/client";

for await (const page of paginate((after) =>
  client.GET("/v1/conversations", { params: { query: { after, limit: 50 } } })
)) {
  console.log(page);
}

for await (const item of paginateItems((after) =>
  client.GET("/v1/conversations", { params: { query: { after } } })
)) {
  console.log(item.id);
}
```

## Webhook signature verification

Uses Web Crypto (`crypto.subtle`) — works on Node, Bun, and Cloudflare Workers.

```ts
import { verifyWebhookSignature } from "@busyhour/client/webhooks";

const valid = await verifyWebhookSignature({
  payload: rawBody, // raw unparsed string or Uint8Array
  signature: req.headers.get("x-busyhour-signature") ?? "",
  secret: process.env.BUSYHOUR_WEBHOOK_SECRET!,
  toleranceSeconds: 300,
});
```

## Regenerating types

```sh
bun run codegen
# or against a local/self-hosted server:
bun run codegen --base-url http://localhost:3000
```
