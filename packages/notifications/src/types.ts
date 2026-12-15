import type { paths } from "@busyhour/client";

type JsonBody<
  P extends keyof paths,
  M extends "post" | "delete",
> = paths[P][M] extends {
  requestBody: { content: { "application/json": infer B } };
}
  ? B
  : never;

type QueryOf<P extends keyof paths, M extends "get"> = paths[P][M] extends {
  parameters: { query?: infer Q };
}
  ? Exclude<Q, undefined>
  : never;

type ResponseOf<
  P extends keyof paths,
  M extends "get" | "post",
  S extends 200 | 202 = 200,
> = paths[P][M] extends {
  responses: Record<S, { content: { "application/json": infer R } }>;
}
  ? R
  : never;

export type SendNotificationInput = JsonBody<"/v1/notifications", "post">;
export type MarkNotificationReadInput = JsonBody<
  "/v1/notifications/read",
  "post"
>;
export type RegisterDeviceTokenInput = JsonBody<"/v1/device-tokens", "post">;
export type RemoveDeviceTokenInput = JsonBody<"/v1/device-tokens", "delete">;
export type ListNotificationsQuery = QueryOf<"/v1/notifications", "get">;

export interface BusyHourNotificationsHelper {
  /** Server-side (API key): trigger an in-app and/or push notification. */
  sendNotification: (
    body: SendNotificationInput
  ) => Promise<ResponseOf<"/v1/notifications", "post", 202>>;
  listNotifications: (
    query?: ListNotificationsQuery
  ) => Promise<ResponseOf<"/v1/notifications", "get">>;
  getUnreadCount: () => Promise<
    ResponseOf<"/v1/notifications/unread-count", "get">
  >;
  markRead: (body: MarkNotificationReadInput) => Promise<undefined>;
  markAllRead: () => Promise<undefined>;
  dismissNotification: (notificationId: string) => Promise<undefined>;
  registerDeviceToken: (body: RegisterDeviceTokenInput) => Promise<undefined>;
  removeDeviceToken: (body: RemoveDeviceTokenInput) => Promise<undefined>;
}
