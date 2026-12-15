import type {
  BusyHourSocket,
  ConnectSocketOptions,
  paths,
} from "@busyhour/client";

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

export type CreateConversationInput = JsonBody<"/v1/conversations", "post">;
export type UpdateConversationInput = JsonBody<
  "/v1/conversations/{conversationId}",
  "patch"
>;
export type MuteConversationInput = JsonBody<
  "/v1/conversations/{conversationId}/mute",
  "post"
>;
export type AddMemberInput = JsonBody<
  "/v1/conversations/{conversationId}/members",
  "post"
>;
export type SetMemberRoleInput = JsonBody<
  "/v1/conversations/{conversationId}/members/{userId}",
  "patch"
>;
export type SendMessageInput = JsonBody<
  "/v1/conversations/{conversationId}/messages",
  "post"
>;
export type UpdateMessageInput = JsonBody<"/v1/messages/{messageId}", "patch">;
export type MarkReadInput = JsonBody<
  "/v1/conversations/{conversationId}/read",
  "post"
>;
export type MarkDeliveredInput = JsonBody<
  "/v1/conversations/{conversationId}/delivered",
  "post"
>;
export type AddMessageReactionInput = JsonBody<
  "/v1/messages/{messageId}/reactions",
  "post"
>;

export type ListConversationsQuery = QueryOf<"/v1/conversations", "get">;
export type SearchConversationsQuery = QueryOf<
  "/v1/conversations/search",
  "get"
>;
export type ListMembersQuery = QueryOf<
  "/v1/conversations/{conversationId}/members",
  "get"
>;
export type ListMessagesQuery = QueryOf<
  "/v1/conversations/{conversationId}/messages",
  "get"
>;
export type SearchMessagesQuery = QueryOf<
  "/v1/conversations/{conversationId}/messages/search",
  "get"
>;
export type RemoveReactionQuery = QueryOf<
  "/v1/messages/{messageId}/reactions",
  "delete"
>;

export interface BusyHourChatsHelper {
  createConversation: (
    body: CreateConversationInput
  ) => Promise<ResponseOf<"/v1/conversations", "post", 201>>;
  listConversations: (
    query?: ListConversationsQuery
  ) => Promise<ResponseOf<"/v1/conversations", "get">>;
  searchConversations: (
    query: SearchConversationsQuery
  ) => Promise<ResponseOf<"/v1/conversations/search", "get">>;
  getConversation: (
    conversationId: string
  ) => Promise<ResponseOf<"/v1/conversations/{conversationId}", "get">>;
  updateConversation: (
    conversationId: string,
    body: UpdateConversationInput
  ) => Promise<ResponseOf<"/v1/conversations/{conversationId}", "patch">>;
  getUnreadCount: (
    conversationId: string
  ) => Promise<
    ResponseOf<"/v1/conversations/{conversationId}/unread-count", "get">
  >;
  muteConversation: (
    conversationId: string,
    body: MuteConversationInput
  ) => Promise<ResponseOf<"/v1/conversations/{conversationId}/mute", "post">>;
  unmuteConversation: (conversationId: string) => Promise<undefined>;
  listMembers: (
    conversationId: string,
    query?: ListMembersQuery
  ) => Promise<ResponseOf<"/v1/conversations/{conversationId}/members", "get">>;
  addMember: (
    conversationId: string,
    body: AddMemberInput
  ) => Promise<
    ResponseOf<"/v1/conversations/{conversationId}/members", "post", 201>
  >;
  setMemberRole: (
    conversationId: string,
    userId: string,
    body: SetMemberRoleInput
  ) => Promise<
    ResponseOf<"/v1/conversations/{conversationId}/members/{userId}", "patch">
  >;
  removeMember: (conversationId: string, userId: string) => Promise<undefined>;
  sendMessage: (
    conversationId: string,
    body: SendMessageInput
  ) => Promise<
    ResponseOf<"/v1/conversations/{conversationId}/messages", "post", 201>
  >;
  listMessages: (
    conversationId: string,
    query?: ListMessagesQuery
  ) => Promise<
    ResponseOf<"/v1/conversations/{conversationId}/messages", "get">
  >;
  searchMessages: (
    conversationId: string,
    query: SearchMessagesQuery
  ) => Promise<
    ResponseOf<"/v1/conversations/{conversationId}/messages/search", "get">
  >;
  editMessage: (
    messageId: string,
    body: UpdateMessageInput
  ) => Promise<ResponseOf<"/v1/messages/{messageId}", "patch">>;
  deleteMessage: (
    messageId: string
  ) => Promise<ResponseOf<"/v1/messages/{messageId}", "delete">>;
  markRead: (conversationId: string, body: MarkReadInput) => Promise<undefined>;
  markDelivered: (
    conversationId: string,
    body: MarkDeliveredInput
  ) => Promise<undefined>;
  getMessageReactions: (
    messageId: string
  ) => Promise<ResponseOf<"/v1/messages/{messageId}/reactions", "get">>;
  addMessageReaction: (
    messageId: string,
    body: AddMessageReactionInput
  ) => Promise<
    | ResponseOf<"/v1/messages/{messageId}/reactions", "post">
    | ResponseOf<"/v1/messages/{messageId}/reactions", "post", 201>
  >;
  removeMessageReaction: (
    messageId: string,
    query: RemoveReactionQuery
  ) => Promise<ResponseOf<"/v1/messages/{messageId}/reactions", "delete">>;
  connectSocket: (
    conversationId: string,
    options?: ConnectSocketOptions
  ) => Promise<BusyHourSocket>;
}
