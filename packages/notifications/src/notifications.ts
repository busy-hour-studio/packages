import type { BusyHourClient } from "@busyhour/client";
import type { BusyHourNotificationsHelper } from "./types";

export function createNotificationsClient(
  client: BusyHourClient
): BusyHourNotificationsHelper {
  return {
    sendNotification(body) {
      return client.POST("/v1/notifications", { body });
    },
    listNotifications(query) {
      return client.GET("/v1/notifications", {
        params: query ? { query } : undefined,
      });
    },
    getUnreadCount() {
      return client.GET("/v1/notifications/unread-count");
    },
    markRead(body) {
      return client.POST("/v1/notifications/read", { body });
    },
    markAllRead() {
      return client.POST("/v1/notifications/read-all");
    },
    dismissNotification(notificationId) {
      return client.DELETE("/v1/notifications/{notificationId}", {
        params: { path: { notificationId } },
      });
    },
    registerDeviceToken(body) {
      return client.POST("/v1/device-tokens", { body });
    },
    removeDeviceToken(body) {
      return client.DELETE("/v1/device-tokens", { body });
    },
  };
}
