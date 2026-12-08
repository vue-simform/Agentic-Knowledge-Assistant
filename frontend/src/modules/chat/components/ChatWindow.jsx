import { useEffect, useRef } from "react";
import MessageBubble from "./MessageBubble.jsx";

// Example questions shown on an empty chat. Clicking one sends it.
const SUGGESTIONS = [
  "How many days of annual leave do employees get?",
  "Show me all products under $50",
  "What is 18% of 2450?",
  "What is the latest stable version of Node.js?",
];

// Animated dots shown while waiting for the AI reply.
function Typing() {
  return (
    <div className="flex items-end gap-2.5">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-semibold text-white">
        AI
      </div>
      <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-4 py-3.5 shadow-sm">
        {[0, 150, 300].map((d) => (
          <span key={d} className="typing-dot h-2 w-2 rounded-full bg-slate-400" style={{ animationDelay: `${d}ms` }} />
        ))}
      </div>
    </div>
  );
}

// Shows the list of chat messages (or a welcome screen when empty).
export default function ChatWindow({ messages, loading, onSuggest }) {
  // A reference to an empty element at the bottom of the list.
  const endRef = useRef(null);
  // Whenever messages change, smoothly scroll down to the newest one.
  useEffect(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), [messages, loading]);

  if (!messages.length && !loading) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-6 overflow-auto p-6 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg">
          <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3l1.9 4.6L18.5 9l-4.6 1.9L12 15.5l-1.9-4.6L5.5 9l4.6-1.4L12 3z" />
          </svg>
        </div>
        <div>
          <h2 className="text-xl font-semibold text-slate-900">How can I help you today?</h2>
          <p className="mt-1 text-sm text-slate-500">
            I can search your documents, query the database, do math and look things up on the web.
          </p>
        </div>
        <div className="grid w-full max-w-xl gap-2 sm:grid-cols-2">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              onClick={() => onSuggest(s)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-sm text-slate-700 shadow-sm transition hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-700"
            >
              {s}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto bg-slate-50/60 px-4 py-5 sm:px-6">
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        {messages.map((m, i) => (
          <MessageBubble key={i} message={m} />
        ))}
        {loading && <Typing />}
        <div ref={endRef} />
      </div>
    </div>
  );
}
