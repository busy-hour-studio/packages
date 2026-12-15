import type { BusyHourClient } from "@busyhour/client";
import type { BusyHourFeedsHelper } from "./types";

export function createFeedsClient(client: BusyHourClient): BusyHourFeedsHelper {
  return {
    createActivity(body) {
      return client.POST("/v1/activities", { body });
    },
    listActivities(query) {
      return client.GET("/v1/activities", {
        params: query ? { query } : undefined,
      });
    },
    getActivity(activityId) {
      return client.GET("/v1/activities/{activityId}", {
        params: { path: { activityId } },
      });
    },
    updateActivity(activityId, body) {
      return client.PATCH("/v1/activities/{activityId}", {
        params: { path: { activityId } },
        body,
      });
    },
    deleteActivity(activityId) {
      return client.DELETE("/v1/activities/{activityId}", {
        params: { path: { activityId } },
      });
    },

    createComment(activityId, body) {
      return client.POST("/v1/activities/{activityId}/comments", {
        params: { path: { activityId } },
        body,
      });
    },
    listComments(activityId, query) {
      return client.GET("/v1/activities/{activityId}/comments", {
        params: query
          ? { path: { activityId }, query }
          : { path: { activityId } },
      });
    },
    getComment(commentId) {
      return client.GET("/v1/comments/{commentId}", {
        params: { path: { commentId } },
      });
    },
    updateComment(commentId, body) {
      return client.PATCH("/v1/comments/{commentId}", {
        params: { path: { commentId } },
        body,
      });
    },
    deleteComment(commentId) {
      return client.DELETE("/v1/comments/{commentId}", {
        params: { path: { commentId } },
      });
    },

    getActivityReactions(activityId) {
      return client.GET("/v1/activities/{activityId}/reactions", {
        params: { path: { activityId } },
      });
    },
    addActivityReaction(activityId, body) {
      return client.POST("/v1/activities/{activityId}/reactions", {
        params: { path: { activityId } },
        body,
      });
    },
    removeActivityReaction(activityId, query) {
      return client.DELETE("/v1/activities/{activityId}/reactions", {
        params: { path: { activityId }, query },
      });
    },

    getCommentReactions(commentId) {
      return client.GET("/v1/comments/{commentId}/reactions", {
        params: { path: { commentId } },
      });
    },
    addCommentReaction(commentId, body) {
      return client.POST("/v1/comments/{commentId}/reactions", {
        params: { path: { commentId } },
        body,
      });
    },
    removeCommentReaction(commentId, query) {
      return client.DELETE("/v1/comments/{commentId}/reactions", {
        params: { path: { commentId }, query },
      });
    },

    followUser(userId) {
      return client.POST("/v1/users/{userId}/follow", {
        params: { path: { userId } },
      });
    },
    unfollowUser(userId) {
      return client.DELETE("/v1/users/{userId}/follow", {
        params: { path: { userId } },
      });
    },
    getMyFollowing(query) {
      return client.GET("/v1/users/me/following", {
        params: query ? { query } : undefined,
      });
    },
    getMyFollowers(query) {
      return client.GET("/v1/users/me/followers", {
        params: query ? { query } : undefined,
      });
    },
    getMyFollowCounts() {
      return client.GET("/v1/users/me/follow-counts");
    },
    getUserFollowCounts(userId) {
      return client.GET("/v1/users/{userId}/follow-counts", {
        params: { path: { userId } },
      });
    },
    getUserFollowing(userId, query) {
      return client.GET("/v1/users/{userId}/following", {
        params: query ? { path: { userId }, query } : { path: { userId } },
      });
    },
    getUserFollowers(userId, query) {
      return client.GET("/v1/users/{userId}/followers", {
        params: query ? { path: { userId }, query } : { path: { userId } },
      });
    },
  };
}
