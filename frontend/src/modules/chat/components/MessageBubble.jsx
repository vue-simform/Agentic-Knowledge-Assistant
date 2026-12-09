import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import AgentSteps from "./AgentSteps.jsx";

// Animated dots shown while the agent has not produced any text yet.
function TypingDots() {
  return (
    <span className="flex items-center gap-1 py-1">
      {[0, 150, 300].map((d) => (
        <span key={d} className="typing-dot h-2 w-2 rounded-full bg-slate-400" style={{ animationDelay: `${d}ms` }} />
      ))}
    </span>
  );
}

// Small text button under an answer (Copy / Try again).
const actionBtn = "rounded-md px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800";

// One chat message. User messages sit on the right (indigo), assistant messages on the left (white).
// Assistant messages render markdown, can show the tools the agent used, and fill in live while streaming.
// `onRetry` is only passed for the last message, so a failed answer gets a "Try again" button.
export default function MessageBubble({ message, onRetry }) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === "user";
  const waiting = message.streaming && !message.content;
  const canCopy = !isUser && !message.isError && !message.streaming && message.content;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard can be blocked (e.g. insecure origin); nothing useful to do */
    }
  };

  const bubble = isUser
    ? "rounded-br-sm bg-indigo-600 text-white"
    : message.isError
      ? "rounded-bl-sm border border-red-200 bg-red-50 text-red-700"
      : "rounded-bl-sm border border-slate-200 bg-white text-slate-800";

  return (
    <div className={`flex items-end gap-2.5 ${isUser ? "flex-row-reverse" : ""}`}>
      <div
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white ${
          isUser ? "bg-slate-700" : message.isError ? "bg-red-500" : "bg-gradient-to-br from-indigo-500 to-violet-600"
        }`}
      >
        {isUser ? "You" : message.isError ? "!" : "AI"}
      </div>
      <div className={`flex min-w-0 max-w-[80%] flex-col ${isUser ? "items-end" : "items-start"}`}>
        {!isUser && <AgentSteps steps={message.steps} streaming={message.streaming} />}
        {(message.content || waiting) && (
          <div className={`max-w-full break-words rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm ${bubble}`}>
            {waiting ? (
              <TypingDots />
            ) : isUser || message.isError ? (
              <span className="whitespace-pre-wrap">{message.content}</span>
            ) : (
              // react-markdown does not render raw HTML, so model output can't inject markup.
              <div className="prose prose-sm prose-slate max-w-none prose-p:my-1.5 prose-pre:my-2 prose-ul:my-1.5 prose-ol:my-1.5">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    table: ({ node: _n, ...props }) => (
                      <div className="overflow-x-auto">
                        <table {...props} />
                      </div>
                    ),
                  }}
                >
                  {message.content}
                </ReactMarkdown>
              </div>
            )}
          </div>
        )}
        {message.stopped && <p className="mt-1 text-xs text-slate-400">Stopped</p>}
        {(canCopy || (message.isError && onRetry)) && (
          <div className="mt-1 flex gap-1">
            {canCopy && (
              <button type="button" onClick={copy} className={actionBtn}>
                {copied ? "Copied ✓" : "Copy"}
              </button>
            )}
            {message.isError && onRetry && (
              <button type="button" onClick={onRetry} className={actionBtn}>
                ↻ Try again
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
