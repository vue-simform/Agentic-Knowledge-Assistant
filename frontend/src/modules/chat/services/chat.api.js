import { apiClient, postStream } from "../../../shared/services/apiClient.js";

// Streams the answer via onEvent(event, data). conversationId is null for a new chat; `signal` = Stop.
export const streamMessage = (message, conversationId, onEvent, signal) =>
  postStream("/chat/stream", { message, conversationId }, onEvent, signal);

// Get the list of recent conversations (for the sidebar).
export const fetchConversations = () => apiClient.get("/conversations").then((r) => r.data);
// Get one conversation with all its messages.
export const fetchConversation = (id) => apiClient.get(`/conversations/${id}`).then((r) => r.data);
// Delete one conversation.
export const deleteConversation = (id) => apiClient.delete(`/conversations/${id}`).then((r) => r.data);
