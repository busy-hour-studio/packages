import { createBusyHourClient } from "@busyhour/client";
import { describe, expect, test } from "bun:test";
import { createChatsClient } from "./index";

describe("@busyhour/chats", () => {
  test("sendMessage and listMessages call conversation message endpoints", async () => {
    const requests: { url: string; method: string; body: string | null }[] = [];

    const client = createBusyHourClient({
      baseUrl: "https://api.example.test",
      token: "jwt_chat",
      fetch: (input, init) => {
        const req = input instanceof Request ? input : new Request(input, init);
        requests.push({
          url: req.url,
          method: req.method,
          body: typeof init?.body === "string" ? init.body : null,
        });

        if (req.method === "POST") {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                data: {
                  id: "msg_1",
                  conversationId: "conv_1",
                  senderId: "user_1",
                  sender: null,
                  sequence: 1,
                  externalId: "ext_m1",
                  type: "user",
                  event: null,
                  body: "hello",
                  attachments: [],
                  reactionCounts: {},
                  quote: null,
                  mentions: null,
                  createdAt: "2026-12-15T12:00:00Z",
                  updatedAt: "2026-12-15T12:00:00Z",
                  editedAt: null,
                  deletedAt: null,
                },
              }),
              { status: 201, headers: { "content-type": "application/json" } }
            )
          );
        }

        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: [],
              meta: { nextCursor: null, hasMore: false },
            }),
            { status: 200, headers: { "content-type": "application/json" } }
          )
        );
      },
    });

    const chats = createChatsClient(client);
    const sent = await chats.sendMessage("conv_1", {
      externalId: "ext_m1",
      body: "hello",
    });
    const list = await chats.listMessages("conv_1", { before: 10, limit: 20 });

    expect(sent.data.id).toBe("msg_1");
    expect(list.data).toEqual([]);
    expect(requests).toEqual([
      {
        url: "https://api.example.test/v1/conversations/conv_1/messages",
        method: "POST",
        body: JSON.stringify({ externalId: "ext_m1", body: "hello" }),
      },
      {
        url: "https://api.example.test/v1/conversations/conv_1/messages?before=10&limit=20",
        method: "GET",
        body: null,
      },
    ]);
  });

  test("connectSocket delegates to client.ws.connect", async () => {
    let connectedUrl = "";
    const client = createBusyHourClient({
      baseUrl: "https://api.example.test",
      token: "jwt_chat",
      createWebSocket: (url) => {
        connectedUrl = url;
        return {
          readyState: 1,
          addEventListener: () => {
            // noop
          },
          send: () => {
            // noop
          },
          close: () => {
            // noop
          },
        };
      },
    });

    const chats = createChatsClient(client);
    const socket = await chats.connectSocket("conv_1", { since: 7 });
    expect(connectedUrl).toBe(
      "wss://api.example.test/v1/conversations/conv_1/ws?since=7"
    );
    socket.close();
  });
});
