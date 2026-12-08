import { useCallback, useEffect, useState } from "react";
import { errorMessage } from "../../../shared/services/apiClient.js";
import * as api from "../services/chat.api.js";

export function useChat() {
  const [messages, setMessages] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [loading, setLoading] = useState(false);

  const refreshConversations = useCallback(async () => {
    try {
      setConversations(await api.fetchConversations());
    } catch {
      /* sidebar list is non-critical */
    }
  }, []);

  useEffect(() => {
    refreshConversations();
  }, [refreshConversations]);

  const send = async (text) => {
    setMessages((m) => [...m, { role: "user", content: text }]);
    setLoading(true);
    try {
      const res = await api.sendMessage(text, conversationId);
      setConversationId(res.conversationId);
      setMessages((m) => [...m, { role: "assistant", content: res.answer }]);
      refreshConversations();
    } catch (e) {
      setMessages((m) => [...m, { role: "assistant", content: errorMessage(e), isError: true }]);
    } finally {
      setLoading(false);
    }
  };

  const newChat = () => {
    setConversationId(null);
    setMessages([]);
  };

  const selectConversation = async (id) => {
    setLoading(true);
    try {
      const conv = await api.fetchConversation(id);
      setConversationId(id);
      setMessages(conv.messages.map(({ role, content }) => ({ role, content })));
    } catch (e) {
      setMessages([{ role: "assistant", content: errorMessage(e), isError: true }]);
    } finally {
      setLoading(false);
    }
  };

  const removeConversation = async (id) => {
    try {
      await api.deleteConversation(id);
      if (id === conversationId) newChat();
      refreshConversations();
    } catch {
      /* ignore */
    }
  };

  return { messages, conversations, conversationId, loading, send, newChat, selectConversation, removeConversation };
}
