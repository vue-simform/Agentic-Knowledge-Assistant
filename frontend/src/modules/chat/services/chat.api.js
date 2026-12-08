import { apiClient, postStream } from "../../../shared/services/apiClient.js";

// Streams the answer: calls onEvent("token" | "reset" | "step" | "meta" | "done" | "error", data).
export const streamMessage = (message, conversationId, onEvent, signal) =>
  postStream("/chat/stream", { message, conversationId }, onEvent, signal);

export const fetchConversations = () => apiClient.get("/conversations").then((r) => r.data);
export const fetchConversation = (id) => apiClient.get(`/conversations/${id}`).then((r) => r.data);
export const deleteConversation = (id) => apiClient.delete(`/conversations/${id}`).then((r) => r.data);
