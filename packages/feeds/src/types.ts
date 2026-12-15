import type { paths } from "@busyhour/client";

type JsonBody<
  P extends keyof paths,
  M extends "post" | "patch",
> = paths[P][M] extends {
  requestBody: { content: { "application/json": infer B } };
}
  ? B
  : never;

type QueryOf<
  P extends keyof paths,
  M extends "get" | "delete",
> = paths[P][M] extends { parameters: { query?: infer Q } }
  ? Exclude<Q, undefined>
  : never;

type ResponseOf<
  P extends keyof paths,
  M extends "get" | "post" | "patch" | "delete",
  S extends 200 | 201 = 200,
> = paths[P][M] extends {
  responses: Record<S, { content: { "application/json": infer R } }>;
}
  ? R
  : never;

export type CreateActivityInput = JsonBody<"/v1/activities", "post">;
export type UpdateActivityInput = JsonBody<
  "/v1/activities/{activityId}",
  "patch"
>;
export type CreateCommentInput = JsonBody<
  "/v1/activities/{activityId}/comments",
  "post"
>;
export type UpdateCommentInput = JsonBody<"/v1/comments/{commentId}", "patch">;
export type AddActivityReactionInput = JsonBody<
  "/v1/activities/{activityId}/reactions",
  "post"
>;
export type AddCommentReactionInput = JsonBody<
  "/v1/comments/{commentId}/reactions",
  "post"
>;

export type ListActivitiesQuery = QueryOf<"/v1/activities", "get">;
export type ListCommentsQuery = QueryOf<
  "/v1/activities/{activityId}/comments",
  "get"
>;
export type RemoveActivityReactionQuery = QueryOf<
  "/v1/activities/{activityId}/reactions",
  "delete"
>;
export type RemoveCommentReactionQuery = QueryOf<
  "/v1/comments/{commentId}/reactions",
  "delete"
>;
export type ListFollowQuery = QueryOf<"/v1/users/me/following", "get">;

export interface BusyHourFeedsHelper {
  createActivity: (
    body: CreateActivityInput
  ) => Promise<ResponseOf<"/v1/activities", "post", 201>>;
  listActivities: (
    query?: ListActivitiesQuery
  ) => Promise<ResponseOf<"/v1/activities", "get">>;
  getActivity: (
    activityId: string
  ) => Promise<ResponseOf<"/v1/activities/{activityId}", "get">>;
  updateActivity: (
    activityId: string,
    body: UpdateActivityInput
  ) => Promise<ResponseOf<"/v1/activities/{activityId}", "patch">>;
  deleteActivity: (activityId: string) => Promise<undefined>;

  createComment: (
    activityId: string,
    body: CreateCommentInput
  ) => Promise<ResponseOf<"/v1/activities/{activityId}/comments", "post", 201>>;
  listComments: (
    activityId: string,
    query?: ListCommentsQuery
  ) => Promise<ResponseOf<"/v1/activities/{activityId}/comments", "get">>;
  getComment: (
    commentId: string
  ) => Promise<ResponseOf<"/v1/comments/{commentId}", "get">>;
  updateComment: (
    commentId: string,
    body: UpdateCommentInput
  ) => Promise<ResponseOf<"/v1/comments/{commentId}", "patch">>;
  deleteComment: (commentId: string) => Promise<undefined>;

  getActivityReactions: (
    activityId: string
  ) => Promise<ResponseOf<"/v1/activities/{activityId}/reactions", "get">>;
  addActivityReaction: (
    activityId: string,
    body: AddActivityReactionInput
  ) => Promise<
    | ResponseOf<"/v1/activities/{activityId}/reactions", "post">
    | ResponseOf<"/v1/activities/{activityId}/reactions", "post", 201>
  >;
  removeActivityReaction: (
    activityId: string,
    query: RemoveActivityReactionQuery
  ) => Promise<ResponseOf<"/v1/activities/{activityId}/reactions", "delete">>;

  getCommentReactions: (
    commentId: string
  ) => Promise<ResponseOf<"/v1/comments/{commentId}/reactions", "get">>;
  addCommentReaction: (
    commentId: string,
    body: AddCommentReactionInput
  ) => Promise<
    | ResponseOf<"/v1/comments/{commentId}/reactions", "post">
    | ResponseOf<"/v1/comments/{commentId}/reactions", "post", 201>
  >;
  removeCommentReaction: (
    commentId: string,
    query: RemoveCommentReactionQuery
  ) => Promise<ResponseOf<"/v1/comments/{commentId}/reactions", "delete">>;

  followUser: (
    userId: string
  ) => Promise<ResponseOf<"/v1/users/{userId}/follow", "post", 201>>;
  unfollowUser: (userId: string) => Promise<undefined>;
  getMyFollowing: (
    query?: ListFollowQuery
  ) => Promise<ResponseOf<"/v1/users/me/following", "get">>;
  getMyFollowers: (
    query?: ListFollowQuery
  ) => Promise<ResponseOf<"/v1/users/me/followers", "get">>;
  getMyFollowCounts: () => Promise<
    ResponseOf<"/v1/users/me/follow-counts", "get">
  >;
  getUserFollowCounts: (
    userId: string
  ) => Promise<ResponseOf<"/v1/users/{userId}/follow-counts", "get">>;
  getUserFollowing: (
    userId: string,
    query?: ListFollowQuery
  ) => Promise<ResponseOf<"/v1/users/{userId}/following", "get">>;
  getUserFollowers: (
    userId: string,
    query?: ListFollowQuery
  ) => Promise<ResponseOf<"/v1/users/{userId}/followers", "get">>;
}
