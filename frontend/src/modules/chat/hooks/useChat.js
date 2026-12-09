import { useCallback, useEffect, useRef, useState } from "react";
import { errorMessage } from "../../../shared/services/apiClient.js";
import * as api from "../services/chat.api.js";

// Custom hook that holds all the chat logic (sending, streaming, stopping, history),
// so the components only have to display things.
export function useChat() {
  const [messages, setMessages] = useState([]); // Messages of the open conversation.
  const [conversations, setConversations] = useState([]); // Past conversations for the sidebar.
  const [conversationId, setConversationId] = useState(null); // null = a new chat that is not saved yet.
  const [loading, setLoading] = useState(false); // True while an answer is being generated.
  const abortRef = useRef(null); // lets the Stop button cancel the answer that is streaming

  // Reloads the sidebar list from the server.
  const refreshConversations = useCallback(async () => {
    try {
      setConversations(await api.fetchConversations());
    } catch {
      /* sidebar list is non-critical */
    }
  }, []);

  // Load the sidebar list once when the page first opens.
  useEffect(() => {
    refreshConversations();
  }, [refreshConversations]);

  // Updates the last message (the assistant reply that is currently streaming in).
  const patchLast = (fn) => setMessages((m) => [...m.slice(0, -1), fn(m[m.length - 1])]);

  // Sends the user's question and shows the answer as it streams in.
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
      // "meta": the server tells us the conversation id (important for a new chat).
      if (event === "meta") setConversationId(data.conversationId);
      // "token": a new piece of the answer, so add it to the end of the text.
      else if (event === "token") patchLast((a) => ({ ...a, content: a.content + data.text }));
      // "reset": the text so far was just the AI thinking before using a tool, so clear it.
      else if (event === "reset") patchLast((a) => ({ ...a, content: "" }));
      // "step": a tool started or finished. Update it if we already have it, otherwise add it.
      else if (event === "step")
        patchLast((a) => {
          const has = a.steps.some((s) => s.id === data.id);
          return { ...a, steps: has ? a.steps.map((s) => (s.id === data.id ? data : s)) : [...a.steps, data] };
        });
      // "done": the answer is complete. Use the final text and tools, then refresh the sidebar.
      else if (event === "done") {
        finished = true;
        patchLast((a) => ({ ...a, content: data.answer, steps: data.steps, streaming: false }));
        refreshConversations();
      } else if (event === "error") {
        // "error": show the error message in place of the answer.
        finished = true;
        patchLast((a) => ({ ...a, content: data.message, isError: true, streaming: false }));
      }
    };

    try {
      await api.streamMessage(text, conversationId, handleEvent, controller.signal);
      // The stream ended without a "done" or "error" event, so the connection must have dropped.
      if (!finished) throw new Error("The connection closed before the answer finished.");
    } catch (e) {
      if (e.name === "AbortError") {
        // The user pressed Stop: keep whatever text arrived so far.
        patchLast((a) => ({ ...a, streaming: false, stopped: true }));
      } else {
        patchLast((a) => ({ ...a, content: errorMessage(e), isError: true, streaming: false }));
      }
    } finally {
      // Always clean up, whether it worked, failed or was stopped.
      abortRef.current = null;
      setLoading(false);
    }
  };

  // Cancels the answer that is currently streaming (the "?." does nothing if nothing is running).
  const stop = () => abortRef.current?.abort();

  // Re-sends the last question after a failed answer.
  const retry = () => {
    const lastQuestion = [...messages].reverse().find((m) => m.role === "user");
    if (!lastQuestion || loading) return;
    setMessages((m) => m.slice(0, -2)); // remove the question and its failed answer; send() adds them again
    send(lastQuestion.content);
  };

  // Starts a fresh, empty chat.
  const newChat = () => {
    setConversationId(null);
    setMessages([]);
  };

  // Opens a past conversation from the sidebar.
  const selectConversation = async (id) => {
    setLoading(true);
    try {
      const conv = await api.fetchConversation(id);
      setConversationId(id);
      // Keep only the fields the screen needs.
      setMessages(conv.messages.map(({ role, content, steps }) => ({ role, content, steps })));
    } catch (e) {
      setMessages([{ role: "assistant", content: errorMessage(e), isError: true }]);
    } finally {
      setLoading(false);
    }
  };

  // Deletes a conversation. If it is the one that is open, switch to a new chat.
  const removeConversation = async (id) => {
    try {
      await api.deleteConversation(id);
      if (id === conversationId) newChat();
      refreshConversations();
    } catch {
      /* ignore */
    }
  };

  // Everything the chat page needs.
  return { messages, conversations, conversationId, loading, send, stop, retry, newChat, selectConversation, removeConversation };
}
