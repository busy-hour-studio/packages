import type { BusyHourClient } from "@busyhour/client";
import type { BusyHourUsersHelper } from "./types";

export function createUsersClient(client: BusyHourClient): BusyHourUsersHelper {
  return {
    getMe() {
      return client.GET("/v1/users/me");
    },
    updateMe(body) {
      return client.PATCH("/v1/users/me", { body });
    },
    blockUser(userId) {
      return client.POST("/v1/users/{userId}/block", {
        params: { path: { userId } },
      });
    },
    unblockUser(userId) {
      return client.DELETE("/v1/users/{userId}/block", {
        params: { path: { userId } },
      });
    },
    muteUser(userId) {
      return client.POST("/v1/users/{userId}/mute", {
        params: { path: { userId } },
      });
    },
    unmuteUser(userId) {
      return client.DELETE("/v1/users/{userId}/mute", {
        params: { path: { userId } },
      });
    },
    listBlocked(query) {
      return client.GET("/v1/users/me/blocked", {
        params: query ? { query } : undefined,
      });
    },
    listMuted(query) {
      return client.GET("/v1/users/me/muted", {
        params: query ? { query } : undefined,
      });
    },

    createSession(body) {
      return client.POST("/v1/sessions", { body });
    },
    listProjectUsers(projectId, query) {
      return client.GET("/v1/projects/{projectId}/users", {
        params: query
          ? { path: { projectId }, query }
          : { path: { projectId } },
      });
    },
    createProjectUser(projectId, body) {
      return client.POST("/v1/projects/{projectId}/users", {
        params: { path: { projectId } },
        body,
      });
    },
    updateProjectUser(projectId, userId, body) {
      return client.PATCH("/v1/projects/{projectId}/users/{userId}", {
        params: { path: { projectId, userId } },
        body,
      });
    },
    deleteProjectUser(projectId, userId) {
      return client.DELETE("/v1/projects/{projectId}/users/{userId}", {
        params: { path: { projectId, userId } },
      });
    },
    batchGetProjectUsers(projectId, body) {
      return client.POST("/v1/projects/{projectId}/users/batch-get", {
        params: { path: { projectId } },
        body,
      });
    },
    listProjectUserBlocked(projectId, userId, query) {
      return client.GET("/v1/projects/{projectId}/users/{userId}/blocked", {
        params: query
          ? { path: { projectId, userId }, query }
          : { path: { projectId, userId } },
      });
    },
    listProjectUserMuted(projectId, userId, query) {
      return client.GET("/v1/projects/{projectId}/users/{userId}/muted", {
        params: query
          ? { path: { projectId, userId }, query }
          : { path: { projectId, userId } },
      });
    },
  };
}
