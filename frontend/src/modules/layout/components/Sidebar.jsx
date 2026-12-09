import { NavLink } from "react-router-dom";

// Shared CSS classes for the icons (size 20px, never shrink).
const icon = "h-5 w-5 shrink-0";
// The menu items. To add a new page to the menu, add an entry here.
const links = [
  {
    to: "/chat", // The URL this item opens.
    label: "Chat", // The text shown next to the icon.
    icon: (
      <svg viewBox="0 0 24 24" className={icon} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
    ),
  },
  {
    to: "/documents",
    label: "Documents",
    icon: (
      <svg viewBox="0 0 24 24" className={icon} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <path d="M14 2v6h6M8 13h8M8 17h5" />
      </svg>
    ),
  },
];

// Left menu with links to the pages. NavLink tells us (isActive) which page we are on.
// On small screens it shrinks to icons only.
export default function Sidebar() {
  return (
    <nav className="flex w-14 shrink-0 flex-col gap-1 border-r border-slate-200 bg-white p-2 sm:w-52 sm:p-3">
      {links.map((l) => (
        <NavLink
          key={l.to}
          to={l.to}
          title={l.label}
          // Highlight the link of the page that is currently open.
          className={({ isActive }) =>
            `flex items-center justify-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition sm:justify-start ${
              isActive ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`
          }
        >
          {l.icon}
          {/* The text label is hidden on small screens (icon only). */}
          <span className="hidden sm:inline">{l.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
