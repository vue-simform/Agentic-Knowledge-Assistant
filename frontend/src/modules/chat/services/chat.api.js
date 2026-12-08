import { apiClient } from "../../../shared/services/apiClient.js";

export const sendMessage = (message, conversationId) =>
  apiClient.post("/chat", { message, conversationId }).then((r) => r.data);

export const fetchConversations = () => apiClient.get("/conversations").then((r) => r.data);
export const fetchConversation = (id) => apiClient.get(`/conversations/${id}`).then((r) => r.data);
export const deleteConversation = (id) => apiClient.delete(`/conversations/${id}`).then((r) => r.data);
