import { useEffect, useState } from "react";

// Friendly label + icon for each tool the agent can call.
// The keys are the tool names used by the backend.
const TOOLS = {
  search_documents: { label: "Searched documents", icon: "📄" },
  search_users: { label: "Searched users", icon: "🗄️" },
  count_users: { label: "Counted users", icon: "🗄️" },
  search_products: { label: "Searched products", icon: "🗄️" },
  search_orders: { label: "Searched orders", icon: "🗄️" },
  order_stats: { label: "Calculated order stats", icon: "🗄️" },
  calculator: { label: "Calculated", icon: "🧮" },
  web_search: { label: "Searched the web", icon: "🌐" },
};
// For a tool we don't know yet, fall back to its raw name and a generic icon.
const toolInfo = (name) => TOOLS[name] ?? { label: name, icon: "🔧" };

// Short readable version of a tool's input, e.g. `query: annual leave`.
const argsText = (args) =>
  Object.entries(args ?? {})
    .filter(([, v]) => v !== undefined && v !== null && v !== "") // Skip empty values.
    .map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : v}`)
    .join(" · ");

// Small icon showing a step's state: spinner (running), red cross (error) or green tick (done).
function StatusIcon({ status }) {
  if (status === "running")
    return (
      <svg className="h-4 w-4 animate-spin text-indigo-500" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
        <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  if (status === "error") return <span className="text-sm text-red-500">✕</span>;
  return <span className="text-sm text-emerald-500">✓</span>;
}

// Shows which tools the agent used to answer. Open while the agent is working, collapsible afterwards.
export default function AgentSteps({ steps, streaming }) {
  const [open, setOpen] = useState(streaming); // Is the detailed list expanded?
  // Collapse automatically once the answer is finished.
  useEffect(() => {
    if (!streaming) setOpen(false);
  }, [streaming]);

  // Nothing to show when the agent used no tools.
  if (!steps?.length) return null;
  const running = steps.some((s) => s.status === "running");

  return (
    <div className="mb-2 w-full rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-600">
      {/* The summary row. Clicking it opens or closes the list. */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-2 px-3 py-2 text-left font-medium"
        aria-expanded={open}
      >
        <span>{running ? "Working…" : `Used ${steps.length} tool${steps.length > 1 ? "s" : ""}`}</span>
        {/* One small icon per tool used. */}
        <span className="flex gap-1">
          {steps.map((s) => (
            <span key={s.id} title={toolInfo(s.name).label}>
              {toolInfo(s.name).icon}
            </span>
          ))}
        </span>
        {/* The arrow flips upside down when the list is open. */}
        <span className={`ml-auto transition ${open ? "rotate-180" : ""}`}>▾</span>
      </button>
      {/* The detailed list: one row per tool with its input and a short preview of its output. */}
      {open && (
        <ul className="grid gap-2 border-t border-slate-200 px-3 py-2">
          {steps.map((s) => (
            <li key={s.id} className="flex items-start gap-2">
              <span className="mt-0.5 shrink-0">
                <StatusIcon status={s.status} />
              </span>
              <div className="min-w-0">
                <p className="font-medium text-slate-700">
                  {toolInfo(s.name).icon} {toolInfo(s.name).label}
                </p>
                {argsText(s.args) && <p className="break-words text-slate-500">{argsText(s.args)}</p>}
                {/* line-clamp-2 limits the preview to 2 lines; hover to read the full text. */}
                {s.output && (
                  <p className="mt-0.5 line-clamp-2 break-words text-slate-400" title={s.output}>
                    → {s.output}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
