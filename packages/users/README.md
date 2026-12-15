# @busyhour/users

Opt-in end-user profiles, block/mute safety, project user management, and session minting helper built on `@busyhour/client`.

## Quick start

```ts
import { createBusyHourClient } from "@busyhour/client";
import { createUsersClient } from "@busyhour/users";

// Server-side (API key)
const server = createBusyHourClient({ apiKey: process.env.BUSYHOUR_API_KEY });
const serverUsers = createUsersClient(server);

const { data: session } = await serverUsers.createSession({
  projectId: "proj_123",
  externalId: "user_1",
  displayName: "Ada",
});

// End-user (session JWT)
const client = createBusyHourClient({ token: session.token });
const users = createUsersClient(client);

const { data: me } = await users.getMe();
await users.blockUser("user_2");
```

## API

### End-user self & safety (session JWT)

- `getMe()` — `GET /v1/users/me`.
- `updateMe(body)` — `PATCH /v1/users/me`.
- `blockUser(userId)` — `POST /v1/users/{userId}/block`.
- `unblockUser(userId)` — `DELETE /v1/users/{userId}/block`.
- `muteUser(userId)` — `POST /v1/users/{userId}/mute`.
- `unmuteUser(userId)` — `DELETE /v1/users/{userId}/mute`.
- `listBlocked(query?)` — `GET /v1/users/me/blocked` (`after`, `limit`).
- `listMuted(query?)` — `GET /v1/users/me/muted` (`after`, `limit`).

### Server / project-scoped (`x-api-key` or console bearer)

- `createSession(body)` — `POST /v1/sessions`.
- `listProjectUsers(projectId, query?)` — `GET /v1/projects/{projectId}/users` (`query`, `after`, `limit`).
- `createProjectUser(projectId, body)` — `POST /v1/projects/{projectId}/users`.
- `updateProjectUser(projectId, userId, body)` — `PATCH /v1/projects/{projectId}/users/{userId}`.
- `deleteProjectUser(projectId, userId)` — `DELETE /v1/projects/{projectId}/users/{userId}`.
- `batchGetProjectUsers(projectId, body)` — `POST /v1/projects/{projectId}/users/batch-get`.
- `listProjectUserBlocked(projectId, userId, query?)` — `GET /v1/projects/{projectId}/users/{userId}/blocked`.
- `listProjectUserMuted(projectId, userId, query?)` — `GET /v1/projects/{projectId}/users/{userId}/muted`.
