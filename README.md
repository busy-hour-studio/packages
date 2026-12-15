# BusyHour SDK Packages

Official TypeScript/JavaScript SDK packages for [BusyHour](https://busyhour.id).

BusyHour is an API-first platform — every endpoint works with plain `fetch`. These packages are **opt-in** wrappers built from the live OpenAPI (`/v1/openapi.json`) and WebSocket (`/v1/ws.json`) specs.

## Packages

| Package                   | Description                                                                                     | Docs                                         |
| ------------------------- | ----------------------------------------------------------------------------------------------- | -------------------------------------------- |
| `@busyhour/client`        | Typed HTTP client, WebSocket client, cursor pagination, webhook verification, and error helpers | [README](./packages/client/README.md)        |
| `@busyhour/chats`         | Conversations, members, messages, receipts, reactions, and realtime chat                        | [README](./packages/chats/README.md)         |
| `@busyhour/calls`         | 1:1 & group calls, TURN credentials, call WebSocket signaling, and WebRTC peer helpers          | [README](./packages/calls/README.md)         |
| `@busyhour/feeds`         | Activities, comments, reactions, and follow/follower graph                                      | [README](./packages/feeds/README.md)         |
| `@busyhour/notifications` | Notifications, unread counts, device tokens, and server-side dispatch                           | [README](./packages/notifications/README.md) |
| `@busyhour/users`         | Sessions, project users, self profile, and block/mute management                                | [README](./packages/users/README.md)         |

## Quick Start

Install `@busyhour/client` and any domain helper you need:

```sh
bun add @busyhour/client @busyhour/chats
```

```ts
import { createChats } from "@busyhour/chats";
import { createBusyHourClient } from "@busyhour/client";

const client = createBusyHourClient({
  token: () => getUserJwt(),
});

const chats = createChats(client);

const { items } = await chats.listConversations({ limit: 20 });
const socket = await chats.connectSocket(items[0].id, {
  onEvent: (frame) => {
    console.log(frame.event, frame);
  },
});
```

See each package's README for full API usage, custom `WebSocket` / `RTCPeerConnection` adapters (React Native / Node), pagination, and webhook verification.

## Development

Requires [Bun](https://bun.sh) `>= 1.4.4`.

```sh
bun install
```

Installing dependencies runs `@busyhour/client`'s `prepare` script (`bun run codegen`), which generates types from `https://api.busyhour.id/v1/openapi.json` and `/v1/ws.json`.

Override the spec source when developing against a local or staging backend:

```sh
BUSYHOUR_SPEC_BASE_URL=https://api-dev.busyhour.id bun run codegen
# or from local files:
BUSYHOUR_SPEC_DIR=/path/to/backend/public bun run codegen
```

Common scripts:

```sh
bun run build         # Build tools/build, @busyhour/client, and all domain packages
bun run test          # Run unit tests across all packages
bun run typecheck     # Run bun check across all packages
bun run lint          # Run eslint .
bun run format:check  # Check Prettier formatting
```

## Releasing

Versioning and releases use [Changesets](https://github.com/changesets/changesets).

```sh
bun run changeset       # Create a changeset for modified packages
bun run release:dry-run # Pack and dry-run publish all packages
```

Merging a changeset to `main` opens a `chore(release): version packages` PR via GitHub Actions; merging that PR builds and publishes updated packages to npm.

## License

MIT
