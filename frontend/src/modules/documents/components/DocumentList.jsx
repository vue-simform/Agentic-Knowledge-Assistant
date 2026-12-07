// Colour of the status badge for each document status.
const BADGE = {
  ready: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  processing: "bg-amber-50 text-amber-700 ring-amber-200",
  failed: "bg-red-50 text-red-700 ring-red-200",
};

// Shows each uploaded document with its status, and a Delete button.
export default function DocumentList({ documents, onDelete }) {
  // Friendly message when the list is empty.
  if (!documents.length)
    return (
      <div className="rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center text-sm text-slate-500">
        No documents uploaded yet.
      </div>
    );
  return (
    <ul className="grid gap-3">
      {documents.map((d) => (
        // "key" helps React track each item; _id is the unique MongoDB id.
        <li
          key={d._id}
          className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <path d="M14 2v6h6" />
            </svg>
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-900" title={d.name}>
              {d.name}
            </p>
            <p className="text-xs text-slate-500">
              {/* Size is stored in bytes, so divide by 1024 to show KB. */}
              {d.chunkCount} chunks · {(d.size / 1024).toFixed(1)} KB
              {d.error ? ` · ${d.error}` : ""}
            </p>
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ring-1 ring-inset ${
              BADGE[d.status] ?? "bg-slate-50 text-slate-600 ring-slate-200"
            }`}
          >
            {d.status}
          </span>
          <button
            onClick={() => onDelete(d._id)}
            className="rounded-lg px-3 py-1.5 text-sm font-medium text-red-600 transition hover:bg-red-50"
          >
            Delete
          </button>
        </li>
      ))}
    </ul>
  );
}
