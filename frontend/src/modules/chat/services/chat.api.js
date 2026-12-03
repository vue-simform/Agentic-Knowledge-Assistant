import { apiClient } from "../../../shared/services/apiClient.js";

// Sends the user's question to the backend and returns the response data ({ answer, sources }).
export const sendMessage = (message) => apiClient.post("/chat", { message }).then((r) => r.data);
