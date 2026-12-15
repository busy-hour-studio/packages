# @busyhour/notifications

Opt-in in-app inbox, FCM device tokens, and server notification trigger helper built on `@busyhour/client`.

## Quick start

```ts
import { createBusyHourClient } from "@busyhour/client";
import { createNotificationsClient } from "@busyhour/notifications";

// End-user (session JWT)
const client = createBusyHourClient({ token: sessionJwt });
const notifications = createNotificationsClient(client);

const { data: unread } = await notifications.getUnreadCount();
const { data: inbox } = await notifications.listNotifications({ limit: 20 });

await notifications.registerDeviceToken({
  platform: "web",
  token: fcmToken,
});

// Server-side (API key)
const server = createBusyHourClient({ apiKey: process.env.BUSYHOUR_API_KEY });
const serverNotifications = createNotificationsClient(server);

await serverNotifications.sendNotification({
  projectId: "proj_123",
  audience: "users",
  audienceUserIds: ["user_1"],
  title: "New reply",
  body: "Ada replied to your post",
  push: true,
});
```

## API

### Server trigger (API key)

- `sendNotification(body)` — `POST /v1/notifications` (`audience`, `userIds`, `title`, `body`, `push`, `data`).

### Inbox & device tokens (session JWT)

- `listNotifications(query?)` — `GET /v1/notifications` (`after`, `limit`).
- `getUnreadCount()` — `GET /v1/notifications/unread-count`.
- `markRead(body)` — `POST /v1/notifications/read` (`notificationIds`).
- `markAllRead()` — `POST /v1/notifications/read-all`.
- `dismissNotification(notificationId)` — `DELETE /v1/notifications/{notificationId}`.
- `registerDeviceToken(body)` — `POST /v1/device-tokens` (`platform`, `token`).
- `removeDeviceToken(body)` — `DELETE /v1/device-tokens` (`token`).
