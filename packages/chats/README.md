# @busyhour/chats

Opt-in conversations, messages, read/delivery receipts, reactions, and realtime WebSocket helper built on `@busyhour/client`.

## Quick start

```ts
import { createChatsClient } from "@busyhour/chats";
import { createBusyHourClient } from "@busyhour/client";

const client = createBusyHourClient({ token: sessionJwt });
const chats = createChatsClient(client);

const { data: conversation } = await chats.createConversation({
  memberUserIds: ["user_2"],
});

const { data: message } = await chats.sendMessage(conversation.id, {
  externalId: "msg_1",
  body: "Hello!",
});

await chats.markRead(conversation.id, { sequence: message.sequence });

const socket = await chats.connectSocket(conversation.id, {
  since: message.sequence,
  reconnect: true,
});

socket.on("message.created", (frame) => {
  console.log(frame.payload.message.body);
});

socket.send({ event: "typing.start" });
```

## API

### Conversations

- `createConversation(body)` — `POST /v1/conversations`.
- `listConversations(query?)` — `GET /v1/conversations` (`after`, `limit`).
- `searchConversations(query)` — `GET /v1/conversations/search` (`query`, `after`, `limit`).
- `getConversation(conversationId)` — `GET /v1/conversations/{conversationId}`.
- `updateConversation(conversationId, body)` — `PATCH /v1/conversations/{conversationId}`.
- `getUnreadCount(conversationId)` — `GET /v1/conversations/{conversationId}/unread-count`.
- `muteConversation(conversationId, body)` — `POST /v1/conversations/{conversationId}/mute` (`mutedUntil`).
- `unmuteConversation(conversationId)` — `DELETE /v1/conversations/{conversationId}/mute`.

### Members

- `listMembers(conversationId, query?)` — `GET /v1/conversations/{conversationId}/members` (`after`, `limit`).
- `addMember(conversationId, body)` — `POST /v1/conversations/{conversationId}/members`.
- `setMemberRole(conversationId, userId, body)` — `PATCH /v1/conversations/{conversationId}/members/{userId}`.
- `removeMember(conversationId, userId)` — `DELETE /v1/conversations/{conversationId}/members/{userId}`.

### Messages, Receipts & Reactions

- `sendMessage(conversationId, body)` — `POST /v1/conversations/{conversationId}/messages`.
- `listMessages(conversationId, query?)` — `GET /v1/conversations/{conversationId}/messages` (`before`, `limit`).
- `searchMessages(conversationId, query)` — `GET /v1/conversations/{conversationId}/messages/search` (`query`, `before`, `limit`).
- `editMessage(messageId, body)` — `PATCH /v1/messages/{messageId}`.
- `deleteMessage(messageId)` — `DELETE /v1/messages/{messageId}`.
- `markRead(conversationId, body)` — `POST /v1/conversations/{conversationId}/read` (`sequence`).
- `markDelivered(conversationId, body)` — `POST /v1/conversations/{conversationId}/delivered` (`sequence`).
- `getMessageReactions(messageId)` — `GET /v1/messages/{messageId}/reactions`.
- `addMessageReaction(messageId, body)` — `POST /v1/messages/{messageId}/reactions` (`type`, `score`).
- `removeMessageReaction(messageId, query)` — `DELETE /v1/messages/{messageId}/reactions` (`type`).

### Realtime

- `connectSocket(conversationId, options?)` — delegates to `client.ws.connect(conversationId, options)` (supports `since`, `reconnect`, `WebSocket`, `createWebSocket`, `onOpen`, `onClose`, `onError`, `onReconnect`, `onEvent`).
