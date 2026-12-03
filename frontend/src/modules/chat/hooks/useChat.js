import { useState } from "react";
import { errorMessage } from "../../../shared/services/apiClient.js";
import { sendMessage } from "../services/chat.api.js";

// Custom hook that holds all the chat logic so the UI components stay simple.
export function useChat() {
  const [messages, setMessages] = useState([]); // All messages shown on screen.
  const [loading, setLoading] = useState(false); // True while waiting for the AI.

  // Called when the user sends a message.
  const send = async (text) => {
    // Show the user's message immediately.
    setMessages((m) => [...m, { role: "user", content: text }]);
    setLoading(true);
    try {
      // Ask the backend and add the AI's reply.
      const { answer, sources } = await sendMessage(text);
      setMessages((m) => [...m, { role: "assistant", content: answer, sources }]);
    } catch (e) {
      // On failure, show the error as a red assistant message.
      setMessages((m) => [...m, { role: "assistant", content: errorMessage(e), isError: true }]);
    } finally {
      setLoading(false); // Runs always: stop the "Thinking…" indicator.
    }
  };

  return { messages, loading, send };
}
