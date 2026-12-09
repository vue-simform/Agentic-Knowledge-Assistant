import { useCallback, useEffect, useRef, useState } from "react";
import { errorMessage } from "../../../shared/services/apiClient.js";
import * as api from "../services/chat.api.js";

export function useChat() {
  const [messages, setMessages] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [loading, setLoading] = useState(false);
  const abortRef = useRef(null); // lets the Stop button cancel the answer that is streaming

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

  // Updates the last message (the assistant reply that is currently streaming in).
  const patchLast = (fn) => setMessages((m) => [...m.slice(0, -1), fn(m[m.length - 1])]);

  const send = async (text) => {
    // Show the user's message and an empty assistant message that fills up as the answer streams in.
    setMessages((m) => [
      ...m,
      { role: "user", content: text },
      { role: "assistant", content: "", steps: [], streaming: true },
    ]);
    setLoading(true);
    let finished = false; // got a "done" or "error" event
    const controller = new AbortController();
    abortRef.current = controller;

    // Applies each event from the server to the assistant message that is being built.
    const handleEvent = (event, data) => {
      if (event === "meta") setConversationId(data.conversationId);
      else if (event === "token") patchLast((a) => ({ ...a, content: a.content + data.text }));
      else if (event === "reset") patchLast((a) => ({ ...a, content: "" }));
      else if (event === "step")
        patchLast((a) => {
          const has = a.steps.some((s) => s.id === data.id);
          return { ...a, steps: has ? a.steps.map((s) => (s.id === data.id ? data : s)) : [...a.steps, data] };
        });
      else if (event === "done") {
        finished = true;
        patchLast((a) => ({ ...a, content: data.answer, steps: data.steps, streaming: false }));
        refreshConversations();
      } else if (event === "error") {
        finished = true;
        patchLast((a) => ({ ...a, content: data.message, isError: true, streaming: false }));
      }
    };

    try {
      await api.streamMessage(text, conversationId, handleEvent, controller.signal);
      if (!finished) throw new Error("The connection closed before the answer finished.");
    } catch (e) {
      if (e.name === "AbortError") {
        // The user pressed Stop: keep whatever text arrived so far.
        patchLast((a) => ({ ...a, streaming: false, stopped: true }));
      } else {
        patchLast((a) => ({ ...a, content: errorMessage(e), isError: true, streaming: false }));
      }
    } finally {
      abortRef.current = null;
      setLoading(false);
    }
  };

  const stop = () => abortRef.current?.abort();

  // Re-sends the last question after a failed answer.
  const retry = () => {
    const lastQuestion = [...messages].reverse().find((m) => m.role === "user");
    if (!lastQuestion || loading) return;
    setMessages((m) => m.slice(0, -2)); // remove the question and its failed answer; send() adds them again
    send(lastQuestion.content);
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
      setMessages(conv.messages.map(({ role, content, steps }) => ({ role, content, steps })));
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

  return { messages, conversations, conversationId, loading, send, stop, retry, newChat, selectConversation, removeConversation };
}
