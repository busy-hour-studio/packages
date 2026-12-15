import { createBusyHourClient } from "@busyhour/client";
import { describe, expect, test } from "bun:test";
import {
  createCallsClient,
  msUntilDeadline,
  type RtcConfigurationLike,
  type RtcPeerConnectionLike,
} from "./index";

describe("@busyhour/calls", () => {
  test("startCall posts to /v1/conversations/{conversationId}/calls", async () => {
    const callsMade: { url: string; method: string; body: string | null }[] =
      [];

    const client = createBusyHourClient({
      baseUrl: "https://api.example.test",
      token: "jwt_call",
      fetch: (input, init) => {
        const req = input instanceof Request ? input : new Request(input, init);
        callsMade.push({
          url: req.url,
          method: req.method,
          body: typeof init?.body === "string" ? init.body : null,
        });

        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: {
                call: {
                  id: "call_1",
                  projectId: "proj_1",
                  conversationId: "conv_1",
                  initiatorUserId: "user_1",
                  media: "audio",
                  status: "ringing",
                  endReason: null,
                  startedAt: null,
                  endedAt: null,
                  deadlineAt: "2026-12-15T12:00:00Z",
                  billedParticipantMinutes: 0,
                  createdAt: "2026-12-15T11:55:00Z",
                },
                participants: [],
                sfuSessionId: "sfu_1",
              },
            }),
            { status: 201, headers: { "content-type": "application/json" } }
          )
        );
      },
    });

    const calls = createCallsClient(client);
    const res = await calls.startCall("conv_1", { media: "audio" });

    expect(res.data.call.id).toBe("call_1");
    expect(callsMade).toEqual([
      {
        url: "https://api.example.test/v1/conversations/conv_1/calls",
        method: "POST",
        body: JSON.stringify({ media: "audio" }),
      },
    ]);
  });

  test("connectSocket sends ping heartbeats, ignores pong, and dispatches call events", async () => {
    const sent: string[] = [];
    let connectedUrl = "";
    const listeners = new Map<string, Set<(ev: unknown) => void>>();

    const client = createBusyHourClient({
      baseUrl: "https://api.example.test",
      token: "jwt_call",
    });

    const calls = createCallsClient(client);
    const socket = await calls.connectSocket("call_1", {
      token: "jwt_call",
      heartbeatMs: 10,
      createWebSocket: (url) => {
        connectedUrl = url;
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
          send: (data) => {
            sent.push(data);
          },
          close: () => {
            // noop
          },
        };
      },
    });

    expect(connectedUrl).toBe("wss://api.example.test/v1/calls/call_1/ws");

    for (const h of listeners.get("open") ?? []) {
      h({});
    }
    await new Promise((resolve) => setTimeout(resolve, 25));
    expect(sent.some((m) => m === "ping")).toBe(true);

    const reasons: string[] = [];
    socket.on("call.ended", (frame) => {
      reasons.push(frame.reason);
    });

    for (const h of listeners.get("message") ?? []) {
      h({ data: "pong" });
      h({
        data: JSON.stringify({
          event: "call.ended",
          callId: "call_1",
          reason: "completed",
        }),
      });
    }

    socket.close();
    expect(reasons).toEqual(["completed"]);
  });

  test("msUntilDeadline computes remaining ms", () => {
    expect(msUntilDeadline(null)).toBeNull();
    expect(
      msUntilDeadline(
        "2026-12-15T12:01:00Z",
        Date.parse("2026-12-15T12:00:00Z")
      )
    ).toBe(60_000);
    expect(
      msUntilDeadline(
        "2026-12-15T11:59:00Z",
        Date.parse("2026-12-15T12:00:00Z")
      )
    ).toBe(0);
  });

  test("createPeerConnection supports custom RTCPeerConnection and TURN fetch", async () => {
    let receivedConfig: RtcConfigurationLike | undefined;

    class MockRtcPeer implements RtcPeerConnectionLike {
      readonly localDescription = null;

      constructor(config?: RtcConfigurationLike) {
        receivedConfig = config;
      }

      createOffer() {
        return Promise.resolve({ type: "offer" as const, sdp: "v=0" });
      }

      createAnswer() {
        return Promise.resolve({ type: "answer" as const, sdp: "v=0" });
      }

      setLocalDescription() {
        return Promise.resolve();
      }

      setRemoteDescription() {
        return Promise.resolve();
      }

      close() {
        // noop
      }
    }

    const client = createBusyHourClient({
      baseUrl: "https://api.example.test",
      token: "jwt_call",
      fetch: () =>
        Promise.resolve(
          new Response(
            JSON.stringify({
              data: {
                iceServers: [
                  {
                    urls: ["turn:turn.example.test:3478"],
                    username: "u",
                    credential: "p",
                  },
                ],
              },
            }),
            { status: 200, headers: { "content-type": "application/json" } }
          )
        ),
    });

    const calls = createCallsClient(client, {
      RTCPeerConnection: MockRtcPeer,
    });

    const peer = await calls.createPeerConnection({ callId: "call_1" });
    expect(peer).toBeInstanceOf(MockRtcPeer);
    expect(receivedConfig?.iceServers).toEqual([
      {
        urls: ["turn:turn.example.test:3478"],
        username: "u",
        credential: "p",
      },
    ]);

    let factoryCalled = false;
    const customPeer = await calls.createPeerConnection({
      createPeerConnection: () => {
        factoryCalled = true;
        return new MockRtcPeer();
      },
    });
    expect(factoryCalled).toBe(true);
    customPeer.close();
  });
});
