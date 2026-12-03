import { useEffect, useRef } from "react";
import MessageBubble from "./MessageBubble.jsx";

// Shows the list of chat messages.
export default function ChatWindow({ messages, loading }) {
  // A reference to an empty element at the bottom of the list.
  const endRef = useRef(null);
  // Whenever messages change, smoothly scroll down to the newest one.
  useEffect(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), [messages, loading]);
  return (
    <div className="chat-window">
      {/* Hint text shown only when there are no messages yet. */}
      {!messages.length && <p className="muted">Upload a document, then ask a question about it.</p>}
      {messages.map((m, i) => (
        <MessageBubble key={i} message={m} />
      ))}
      {/* Shown while waiting for the AI reply. */}
      {loading && <p className="muted">Thinking…</p>}
      <div ref={endRef} />
    </div>
  );
}
