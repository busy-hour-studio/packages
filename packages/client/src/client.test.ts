import { describe, expect, test } from "bun:test";
import { BusyHourError, createBusyHourClient, isBusyHourError } from "./index";

describe("createBusyHourClient", () => {
  test("injects x-api-key and async bearer token on HTTP requests", async () => {
    const captured: {
      url: string;
      apiKey: string | null;
      auth: string | null;
    }[] = [];

    const client = createBusyHourClient({
      baseUrl: "https://api.example.test",
      apiKey: "bh_live_123",
      token: async () => Promise.resolve("jwt_abc"),
      fetch: (input, init) => {
        const req = input instanceof Request ? input : new Request(input, init);
        captured.push({
          url: req.url,
          apiKey: req.headers.get("x-api-key"),
          auth: req.headers.get("authorization"),
        });
        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: {
                token: "jwt_new",
                expiresAt: "2026-12-10T10:00:00Z",
                user: {
                  id: "u1",
                  externalId: "ext_1",
                  displayName: "Ada",
                  avatarUrl: null,
                  attributes: {},
                  createdAt: "2026-12-10T09:00:00Z",
                  updatedAt: "2026-12-10T09:00:00Z",
                },
              },
            }),
            { status: 201, headers: { "content-type": "application/json" } }
          )
        );
      },
    });

    const result = await client.POST("/v1/sessions", {
      body: {
        projectId: "proj_1",
        externalId: "ext_1",
        displayName: "Ada",
      },
    });

    expect(result.data.token).toBe("jwt_new");
    expect(captured).toEqual([
      {
        url: "https://api.example.test/v1/sessions",
        apiKey: "bh_live_123",
        auth: "Bearer jwt_abc",
      },
    ]);
  });

  test("unwrap throws BusyHourError with WireError code and HTTP status", async () => {
    const client = createBusyHourClient({
      baseUrl: "https://api.example.test",
      token: "jwt_abc",
      fetch: async () =>
        Promise.resolve(
          new Response(
            JSON.stringify({
              error: {
                code: "INSUFFICIENT_BALANCE",
                message: "Wallet balance is too low",
              },
            }),
            { status: 402, headers: { "content-type": "application/json" } }
          )
        ),
    });

    let caught: unknown;
    try {
      await client.GET("/v1/conversations");
    } catch (err) {
      caught = err;
    }

    expect(isBusyHourError(caught)).toBe(true);
    if (caught instanceof BusyHourError) {
      expect(caught.code).toBe("INSUFFICIENT_BALANCE");
      expect(caught.message).toBe("Wallet balance is too low");
      expect(caught.status).toBe(402);
    }
  });

  test("ws.connect authenticates via subprotocol and dispatches typed events", async () => {
    const sent: string[] = [];
    let connectedUrl = "";
    let connectedProtocols: string | string[] | undefined;
    const listeners = new Map<string, Set<(ev: unknown) => void>>();

    class MockWebSocket {
      readonly readyState = 1;

      constructor(url: string | URL, protocols?: string | string[]) {
        connectedUrl = String(url);
        connectedProtocols = protocols;
      }

      addEventListener(type: string, listener: (ev: unknown) => void): void {
        let set = listeners.get(type);
        if (!set) {
          set = new Set();
          listeners.set(type, set);
        }
        set.add(listener);
      }

      send(data: string): void {
        sent.push(data);
      }

      close(): void {
        // noop
      }
    }

    const client = createBusyHourClient({
      baseUrl: "https://api.example.test",
      token: "jwt_ws",
      WebSocket: MockWebSocket,
    });

    const socket = await client.ws.connect("conv_123", { since: 42 });

    expect(connectedUrl).toBe(
      "wss://api.example.test/v1/conversations/conv_123/ws?since=42"
    );
    expect(connectedProtocols).toEqual(["bearer", "jwt_ws"]);

    const typingUsers: string[] = [];
    socket.on("typing.start", (frame) => {
      typingUsers.push(frame.payload.userId);
    });

    socket.send({ event: "typing.start" });
    expect(sent).toEqual([JSON.stringify({ event: "typing.start" })]);

    for (const handler of listeners.get("message") ?? []) {
      handler({
        data: JSON.stringify({
          v: 1,
          conversationId: "conv_123",
          at: "2026-12-10T09:00:00Z",
          event: "typing.start",
          payload: { userId: "user_9" },
        }),
      });
    }

    expect(typingUsers).toEqual(["user_9"]);
  });

  test("ws.connect supports custom createWebSocket factory", async () => {
    const sent: string[] = [];
    let receivedUrl = "";
    let receivedProtocols: string[] = [];

    const client = createBusyHourClient({
      baseUrl: "https://api.example.test",
      token: "jwt_custom",
      createWebSocket: async (url, protocols) => {
        receivedUrl = url;
        receivedProtocols = protocols;
        return Promise.resolve({
          readyState: 1,
          addEventListener: () => {
            // noop
          },
          send: (data: string) => {
            sent.push(data);
          },
          close: () => {
            // noop
          },
        });
      },
    });

    const socket = await client.ws.connect("conv_rn");
    socket.send({ event: "typing.stop" });

    expect(receivedUrl).toBe(
      "wss://api.example.test/v1/conversations/conv_rn/ws"
    );
    expect(receivedProtocols).toEqual(["bearer", "jwt_custom"]);
    expect(sent).toEqual([JSON.stringify({ event: "typing.stop" })]);
  });
});
