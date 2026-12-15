import { createBusyHourClient } from "@busyhour/client";
import { describe, expect, test } from "bun:test";
import { createUsersClient } from "./index";

describe("@busyhour/users", () => {
  test("createSession posts to /v1/sessions with API key", async () => {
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
                token: "jwt_1",
                expiresAt: "2026-12-15T13:00:00Z",
                user: {
                  id: "u1",
                  projectId: "proj_1",
                  externalId: "ext_1",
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

    const users = createUsersClient(server);
    const session = await users.createSession({
      projectId: "proj_1",
      externalId: "ext_1",
      displayName: "Ada",
    });

    expect(session.data.token).toBe("jwt_1");
    expect(calledUrl).toBe("https://api.example.test/v1/sessions");
  });

  test("getMe and blockUser call /v1/users endpoints", async () => {
    const urls: string[] = [];
    const client = createBusyHourClient({
      baseUrl: "https://api.example.test",
      token: "jwt_user",
      fetch: (input) => {
        const url = input instanceof Request ? input.url : String(input);
        urls.push(url);

        if (url.endsWith("/me")) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                data: {
                  id: "u1",
                  projectId: "proj_1",
                  externalId: "ext_1",
                  displayName: "Ada",
                  avatarUrl: null,
                  attributes: {},
                  createdAt: "2026-12-15T12:00:00Z",
                },
              }),
              { status: 200, headers: { "content-type": "application/json" } }
            )
          );
        }

        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: {
                kind: "block",
                createdAt: "2026-12-15T12:00:00Z",
                user: {
                  id: "u2",
                  projectId: "proj_1",
                  externalId: "ext_2",
                  displayName: "Grace",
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

    const users = createUsersClient(client);
    const me = await users.getMe();
    const blocked = await users.blockUser("u2");

    expect(me.data.id).toBe("u1");
    expect(blocked.data.user.id).toBe("u2");
    expect(urls).toEqual([
      "https://api.example.test/v1/users/me",
      "https://api.example.test/v1/users/u2/block",
    ]);
  });
});
