// History of past conversations with a "New chat" button. Hidden on small screens.
export default function ConversationList({ conversations, activeId, onSelect, onNew, onDelete }) {
  return (
    <aside className="hidden w-64 shrink-0 flex-col gap-3 md:flex">
      <button
        onClick={onNew}
        className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-700"
      >
        <span className="text-lg leading-none">+</span> New chat
      </button>
      <p className="px-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Recent</p>
      <ul className="flex flex-col gap-1 overflow-auto">
        {conversations.map((c) => {
          // The conversation that is currently open is highlighted.
          const active = c._id === activeId;
          return (
            <li
              key={c._id}
              className={`group flex items-center gap-1 rounded-lg border px-3 py-2 text-sm transition ${
                active
                  ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                  : "border-transparent text-slate-600 hover:bg-white hover:text-slate-900"
              }`}
            >
              {/* Clicking the title opens the conversation. */}
              <button onClick={() => onSelect(c._id)} title={c.title} className="min-w-0 flex-1 truncate text-left">
                {c.title}
              </button>
              {/* The delete (×) button only appears when you hover over the row ("group-hover"). */}
              <button
                aria-label="Delete conversation"
                onClick={() => onDelete(c._id)}
                className="rounded px-1.5 text-lg leading-none text-slate-400 opacity-0 transition hover:bg-red-50 hover:text-red-600 focus:opacity-100 group-hover:opacity-100"
              >
                ×
              </button>
            </li>
          );
        })}
        {/* Shown when there are no saved conversations yet. */}
        {!conversations.length && <li className="px-1 text-sm text-slate-400">No conversations yet</li>}
      </ul>
    </aside>
  );
}
