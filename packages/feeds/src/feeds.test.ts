import { createBusyHourClient } from "@busyhour/client";
import { describe, expect, test } from "bun:test";
import { createFeedsClient } from "./index";

describe("@busyhour/feeds", () => {
  test("createActivity and listActivities call /v1/activities", async () => {
    const requests: { url: string; method: string; body: string | null }[] = [];

    const client = createBusyHourClient({
      baseUrl: "https://api.example.test",
      token: "jwt_feed",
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
                  id: "act_1",
                  projectId: "proj_1",
                  userId: "user_1",
                  actor: null,
                  verb: "post",
                  object: "post:1",
                  body: "hello feed",
                  attachments: [],
                  attributes: {},
                  reactionCounts: {},
                  commentCount: 0,
                  createdAt: "2026-12-15T12:00:00Z",
                  updatedAt: "2026-12-15T12:00:00Z",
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

    const feeds = createFeedsClient(client);
    const created = await feeds.createActivity({
      verb: "post",
      body: "hello feed",
    });
    const list = await feeds.listActivities({ following: "true", limit: 10 });

    expect(created.data.id).toBe("act_1");
    expect(list.data).toEqual([]);
    expect(requests).toEqual([
      {
        url: "https://api.example.test/v1/activities",
        method: "POST",
        body: JSON.stringify({
          verb: "post",
          body: "hello feed",
        }),
      },
      {
        url: "https://api.example.test/v1/activities?following=true&limit=10",
        method: "GET",
        body: null,
      },
    ]);
  });

  test("followUser posts to /v1/users/{userId}/follow", async () => {
    let calledUrl = "";
    const client = createBusyHourClient({
      baseUrl: "https://api.example.test",
      token: "jwt_feed",
      fetch: (input) => {
        calledUrl = input instanceof Request ? input.url : String(input);
        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: {
                kind: "follow",
                createdAt: "2026-12-15T12:00:00Z",
                user: {
                  id: "user_2",
                  projectId: "proj_1",
                  externalId: "ext_2",
                  displayName: "Ada",
                  avatarUrl: null,
                  attributes: {},
                  createdAt: "2026-12-15T12:00:00Z",
                },
              },
            }),
            { status: 201, headers: { "content-type": "application/json" } }
          )
        );
      },
    });

    const feeds = createFeedsClient(client);
    const rel = await feeds.followUser("user_2");
    expect(rel.data.user.id).toBe("user_2");
    expect(calledUrl).toBe("https://api.example.test/v1/users/user_2/follow");
  });
});
