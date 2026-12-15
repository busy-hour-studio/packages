# @busyhour/chats

Opt-in conversations, messages, read/delivery receipts, reactions, and realtime WebSocket helper built on `@busyhour/client`.

## Usage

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

const socket = await chats.connectSocket(conversation.id, {
  reconnect: true,
});
socket.on("message.created", (frame) => {
  console.log(frame.payload.message.body);
});
```
