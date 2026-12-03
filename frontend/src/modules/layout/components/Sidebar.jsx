import { NavLink } from "react-router-dom";

// Left menu with links to the pages. NavLink adds an "active" class to the current page's link.
export default function Sidebar() {
  return (
    <nav className="sidebar">
      <NavLink to="/chat">Chat</NavLink>
      <NavLink to="/documents">Documents</NavLink>
    </nav>
  );
}
