import type { paths } from "@busyhour/client";

type JsonBody<
  P extends keyof paths,
  M extends "post" | "patch",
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
  M extends "get" | "post" | "patch",
  S extends 200 | 201 = 200,
> = paths[P][M] extends {
  responses: Record<S, { content: { "application/json": infer R } }>;
}
  ? R
  : never;

export type CreateSessionInput = JsonBody<"/v1/sessions", "post">;
export type UpdateSelfInput = JsonBody<"/v1/users/me", "patch">;
export type CreateProjectUserInput = JsonBody<
  "/v1/projects/{projectId}/users",
  "post"
>;
export type UpdateProjectUserInput = JsonBody<
  "/v1/projects/{projectId}/users/{userId}",
  "patch"
>;
export type BatchGetProjectUsersInput = JsonBody<
  "/v1/projects/{projectId}/users/batch-get",
  "post"
>;

export type ListRelationshipsQuery = QueryOf<"/v1/users/me/blocked", "get">;
export type ListProjectUsersQuery = QueryOf<
  "/v1/projects/{projectId}/users",
  "get"
>;

export interface BusyHourUsersHelper {
  // End-user self & block/mute
  getMe: () => Promise<ResponseOf<"/v1/users/me", "get">>;
  updateMe: (
    body: UpdateSelfInput
  ) => Promise<ResponseOf<"/v1/users/me", "patch">>;
  blockUser: (
    userId: string
  ) => Promise<ResponseOf<"/v1/users/{userId}/block", "post", 201>>;
  unblockUser: (userId: string) => Promise<undefined>;
  muteUser: (
    userId: string
  ) => Promise<ResponseOf<"/v1/users/{userId}/mute", "post", 201>>;
  unmuteUser: (userId: string) => Promise<undefined>;
  listBlocked: (
    query?: ListRelationshipsQuery
  ) => Promise<ResponseOf<"/v1/users/me/blocked", "get">>;
  listMuted: (
    query?: ListRelationshipsQuery
  ) => Promise<ResponseOf<"/v1/users/me/muted", "get">>;

  // Server / project-scoped
  createSession: (
    body: CreateSessionInput
  ) => Promise<ResponseOf<"/v1/sessions", "post", 201>>;
  listProjectUsers: (
    projectId: string,
    query?: ListProjectUsersQuery
  ) => Promise<ResponseOf<"/v1/projects/{projectId}/users", "get">>;
  createProjectUser: (
    projectId: string,
    body: CreateProjectUserInput
  ) => Promise<ResponseOf<"/v1/projects/{projectId}/users", "post", 201>>;
  updateProjectUser: (
    projectId: string,
    userId: string,
    body: UpdateProjectUserInput
  ) => Promise<ResponseOf<"/v1/projects/{projectId}/users/{userId}", "patch">>;
  deleteProjectUser: (projectId: string, userId: string) => Promise<undefined>;
  batchGetProjectUsers: (
    projectId: string,
    body: BatchGetProjectUsersInput
  ) => Promise<ResponseOf<"/v1/projects/{projectId}/users/batch-get", "post">>;
  listProjectUserBlocked: (
    projectId: string,
    userId: string,
    query?: ListRelationshipsQuery
  ) => Promise<
    ResponseOf<"/v1/projects/{projectId}/users/{userId}/blocked", "get">
  >;
  listProjectUserMuted: (
    projectId: string,
    userId: string,
    query?: ListRelationshipsQuery
  ) => Promise<
    ResponseOf<"/v1/projects/{projectId}/users/{userId}/muted", "get">
  >;
}
