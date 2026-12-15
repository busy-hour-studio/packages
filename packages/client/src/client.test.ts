import { describe, expect, test } from "bun:test";
import {
  BusyHourError,
  createBusyHourClient,
  isBusyHourError,
  paginate,
  paginateItems,
  verifyWebhookSignature,
} from "./index";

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

  test("ws.connect auto-reconnects with ?since=<lastSequence> when opted in", async () => {
    const urls: string[] = [];
    const perConnectionListeners: Map<string, Set<(ev: unknown) => void>>[] =
      [];
    const reconnects: { attempt: number; since: number | undefined }[] = [];

    const client = createBusyHourClient({
      baseUrl: "https://api.example.test",
      token: "jwt_rec",
      createWebSocket: (url) => {
        urls.push(url);
        const listeners = new Map<string, Set<(ev: unknown) => void>>();
        perConnectionListeners.push(listeners);

        return {
          readyState: 1,
          addEventListener(type, listener) {
            let set = listeners.get(type);
            if (!set) {
              set = new Set();
              listeners.set(type, set);
            }
            set.add(listener);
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

    const socket = await client.ws.connect("conv_rec", {
      since: 10,
      reconnect: { baseDelayMs: 5, maxDelayMs: 10, maxRetries: 2 },
      onReconnect: (attempt, since) => {
        reconnects.push({ attempt, since });
      },
    });

    const firstListeners = perConnectionListeners[0];
    for (const h of firstListeners?.get("message") ?? []) {
      h({
        data: JSON.stringify({
          v: 1,
          conversationId: "conv_rec",
          at: "2026-12-10T09:00:00Z",
          sequence: 15,
          event: "typing.start",
          payload: { userId: "u1" },
        }),
      });
    }

    for (const h of firstListeners?.get("close") ?? []) {
      h({ code: 1006, reason: "network drop", wasClean: false });
    }

    await new Promise((resolve) => setTimeout(resolve, 30));

    expect(urls).toEqual([
      "wss://api.example.test/v1/conversations/conv_rec/ws?since=10",
      "wss://api.example.test/v1/conversations/conv_rec/ws?since=15",
    ]);
    expect(reconnects).toEqual([{ attempt: 1, since: 15 }]);

    socket.close();
    const secondListeners = perConnectionListeners[1];
    for (const h of secondListeners?.get("close") ?? []) {
      h({ code: 1000, reason: "normal", wasClean: true });
    }
    await new Promise((resolve) => setTimeout(resolve, 25));
    expect(urls).toHaveLength(2);
  });
});

describe("paginate", () => {
  test("iterates pages and items until hasMore is false", async () => {
    const pages = new Map<
      string | undefined,
      { data: number[]; meta: { nextCursor: string | null; hasMore: boolean } }
    >([
      [undefined, { data: [1, 2], meta: { nextCursor: "c1", hasMore: true } }],
      ["c1", { data: [3], meta: { nextCursor: null, hasMore: false } }],
    ]);

    const collectedPages: number[][] = [];
    for await (const page of paginate((cursor) => {
      const hit = pages.get(cursor);
      if (!hit) throw new Error("unexpected cursor");
      return Promise.resolve(hit);
    })) {
      collectedPages.push(page);
    }

    const collectedItems: number[] = [];
    for await (const item of paginateItems((cursor) => {
      const hit = pages.get(cursor);
      if (!hit) throw new Error("unexpected cursor");
      return Promise.resolve(hit);
    })) {
      collectedItems.push(item);
    }

    expect(collectedPages).toEqual([[1, 2], [3]]);
    expect(collectedItems).toEqual([1, 2, 3]);
  });
});

describe("verifyWebhookSignature", () => {
  async function sign(secret: string, timestamp: number, rawBody: string) {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    const mac = await crypto.subtle.sign(
      "HMAC",
      key,
      encoder.encode(`${timestamp}.${rawBody}`)
    );
    const hex = [...new Uint8Array(mac)]
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    return `t=${timestamp},v1=${hex}`;
  }

  test("verifies valid signature and rejects tampering, wrong secret, or stale timestamp", async () => {
    const secret = "whsec_test_secret";
    const body = JSON.stringify({ event: "message.created", id: "m1" });
    const ts = 1_700_000_000;
    const header = await sign(secret, ts, body);

    expect(
      await verifyWebhookSignature({
        payload: body,
        signature: header,
        secret,
        nowSeconds: ts + 60,
      })
    ).toBe(true);

    expect(
      await verifyWebhookSignature({
        payload: `${body} `,
        signature: header,
        secret,
        nowSeconds: ts + 60,
      })
    ).toBe(false);

    expect(
      await verifyWebhookSignature({
        payload: body,
        signature: header,
        secret: "whsec_wrong",
        nowSeconds: ts + 60,
      })
    ).toBe(false);

    expect(
      await verifyWebhookSignature({
        payload: body,
        signature: header,
        secret,
        toleranceSeconds: 300,
        nowSeconds: ts + 301,
      })
    ).toBe(false);
  });
});
