// One chat message. User messages sit on the right (indigo), assistant messages on the left (white).
// Failed messages are shown in red.
export default function MessageBubble({ message }) {
  const isUser = message.role === "user";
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
      <div className={`max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm ${bubble}`}>
        {message.content}
      </div>
    </div>
  );
}
