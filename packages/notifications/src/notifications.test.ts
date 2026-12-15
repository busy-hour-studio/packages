import { createBusyHourClient } from "@busyhour/client";
import { describe, expect, test } from "bun:test";
import { createNotificationsClient } from "./index";

describe("@busyhour/notifications", () => {
  test("listNotifications, getUnreadCount, and registerDeviceToken call expected endpoints", async () => {
    const requests: { url: string; method: string; body: string | null }[] = [];

    const client = createBusyHourClient({
      baseUrl: "https://api.example.test",
      token: "jwt_notif",
      fetch: (input, init) => {
        const req = input instanceof Request ? input : new Request(input, init);
        requests.push({
          url: req.url,
          method: req.method,
          body: typeof init?.body === "string" ? init.body : null,
        });

        if (req.url.endsWith("/unread-count")) {
          return Promise.resolve(
            new Response(JSON.stringify({ data: { count: 3 } }), {
              status: 200,
              headers: { "content-type": "application/json" },
            })
          );
        }

        if (req.url.endsWith("/device-tokens")) {
          return Promise.resolve(new Response(null, { status: 204 }));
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

    const notifications = createNotificationsClient(client);
    const list = await notifications.listNotifications({ limit: 15 });
    const count = await notifications.getUnreadCount();
    await notifications.registerDeviceToken({
      platform: "web",
      token: "fcm_token_1",
    });

    expect(list.data).toEqual([]);
    expect(count.data.count).toBe(3);
    expect(requests).toEqual([
      {
        url: "https://api.example.test/v1/notifications?limit=15",
        method: "GET",
        body: null,
      },
      {
        url: "https://api.example.test/v1/notifications/unread-count",
        method: "GET",
        body: null,
      },
      {
        url: "https://api.example.test/v1/device-tokens",
        method: "POST",
        body: JSON.stringify({ platform: "web", token: "fcm_token_1" }),
      },
    ]);
  });

  test("sendNotification posts with API key to /v1/notifications", async () => {
    let calledUrl = "";
    const server = createBusyHourClient({
      baseUrl: "https://api.example.test",
      apiKey: "bh_live_123",
      fetch: (input) => {
        calledUrl = input instanceof Request ? input.url : String(input);
        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: {
                id: "req_1",
                status: "pending",
                audience: "users",
                totalRecipients: 1,
                createdAt: "2026-12-15T12:00:00Z",
              },
            }),
            { status: 202, headers: { "content-type": "application/json" } }
          )
        );
      },
    });

    const notifications = createNotificationsClient(server);
    const res = await notifications.sendNotification({
      projectId: "proj_1",
      audience: "users",
      audienceUserIds: ["user_1"],
      title: "New message",
      body: "You have a reply",
    });

    expect(res.data.id).toBe("req_1");
    expect(calledUrl).toBe("https://api.example.test/v1/notifications");
  });
});
