import type { BusyHourClient } from "@busyhour/client";
import type { BusyHourChatsHelper } from "./types";

export function createChatsClient(client: BusyHourClient): BusyHourChatsHelper {
  return {
    createConversation(body) {
      return client.POST("/v1/conversations", { body });
    },
    listConversations(query) {
      return client.GET("/v1/conversations", {
        params: query ? { query } : undefined,
      });
    },
    searchConversations(query) {
      return client.GET("/v1/conversations/search", {
        params: { query },
      });
    },
    getConversation(conversationId) {
      return client.GET("/v1/conversations/{conversationId}", {
        params: { path: { conversationId } },
      });
    },
    updateConversation(conversationId, body) {
      return client.PATCH("/v1/conversations/{conversationId}", {
        params: { path: { conversationId } },
        body,
      });
    },
    getUnreadCount(conversationId) {
      return client.GET("/v1/conversations/{conversationId}/unread-count", {
        params: { path: { conversationId } },
      });
    },
    muteConversation(conversationId, body) {
      return client.POST("/v1/conversations/{conversationId}/mute", {
        params: { path: { conversationId } },
        body,
      });
    },
    unmuteConversation(conversationId) {
      return client.DELETE("/v1/conversations/{conversationId}/mute", {
        params: { path: { conversationId } },
      });
    },
    listMembers(conversationId, query) {
      return client.GET("/v1/conversations/{conversationId}/members", {
        params: query
          ? { path: { conversationId }, query }
          : { path: { conversationId } },
      });
    },
    addMember(conversationId, body) {
      return client.POST("/v1/conversations/{conversationId}/members", {
        params: { path: { conversationId } },
        body,
      });
    },
    setMemberRole(conversationId, userId, body) {
      return client.PATCH(
        "/v1/conversations/{conversationId}/members/{userId}",
        {
          params: { path: { conversationId, userId } },
          body,
        }
      );
    },
    removeMember(conversationId, userId) {
      return client.DELETE(
        "/v1/conversations/{conversationId}/members/{userId}",
        {
          params: { path: { conversationId, userId } },
        }
      );
    },
    sendMessage(conversationId, body) {
      return client.POST("/v1/conversations/{conversationId}/messages", {
        params: { path: { conversationId } },
        body,
      });
    },
    listMessages(conversationId, query) {
      return client.GET("/v1/conversations/{conversationId}/messages", {
        params: query
          ? { path: { conversationId }, query }
          : { path: { conversationId } },
      });
    },
    searchMessages(conversationId, query) {
      return client.GET("/v1/conversations/{conversationId}/messages/search", {
        params: { path: { conversationId }, query },
      });
    },
    editMessage(messageId, body) {
      return client.PATCH("/v1/messages/{messageId}", {
        params: { path: { messageId } },
        body,
      });
    },
    deleteMessage(messageId) {
      return client.DELETE("/v1/messages/{messageId}", {
        params: { path: { messageId } },
      });
    },
    markRead(conversationId, body) {
      return client.POST("/v1/conversations/{conversationId}/read", {
        params: { path: { conversationId } },
        body,
      });
    },
    markDelivered(conversationId, body) {
      return client.POST("/v1/conversations/{conversationId}/delivered", {
        params: { path: { conversationId } },
        body,
      });
    },
    getMessageReactions(messageId) {
      return client.GET("/v1/messages/{messageId}/reactions", {
        params: { path: { messageId } },
      });
    },
    addMessageReaction(messageId, body) {
      return client.POST("/v1/messages/{messageId}/reactions", {
        params: { path: { messageId } },
        body,
      });
    },
    removeMessageReaction(messageId, query) {
      return client.DELETE("/v1/messages/{messageId}/reactions", {
        params: { path: { messageId }, query },
      });
    },
    connectSocket(conversationId, options) {
      return client.ws.connect(conversationId, options);
    },
  };
}
