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

// One chat message. User messages sit on the right (indigo), assistant messages on the left (white).
// Assistant messages can show the tools the agent used, and fill in live while streaming.
export default function MessageBubble({ message }) {
  const isUser = message.role === "user";
  const waiting = message.streaming && !message.content;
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
      <div className={`flex max-w-[80%] flex-col ${isUser ? "items-end" : "items-start"}`}>
        {!isUser && <AgentSteps steps={message.steps} streaming={message.streaming} />}
        {(message.content || waiting) && (
          <div className={`whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm ${bubble}`}>
            {waiting ? <TypingDots /> : message.content}
          </div>
        )}
      </div>
    </div>
  );
}
