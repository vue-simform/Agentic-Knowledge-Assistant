// The top bar showing the app logo and name.
export default function Header() {
  return (
    <header className="flex items-center gap-3 border-b border-slate-200 bg-white px-5 py-3 shadow-sm">
      {/* Logo: a sparkle icon on a coloured square. */}
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3l1.9 4.6L18.5 9l-4.6 1.9L12 15.5l-1.9-4.6L5.5 9l4.6-1.4L12 3z" />
          <path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z" />
        </svg>
      </div>
      <div className="leading-tight">
        <h1 className="text-base font-semibold text-slate-900">Agentic Knowledge Assistant</h1>
        {/* The tagline is hidden on very small screens. */}
        <p className="hidden text-xs text-slate-500 sm:block">Ask your documents, database and the web</p>
      </div>
    </header>
  );
}
