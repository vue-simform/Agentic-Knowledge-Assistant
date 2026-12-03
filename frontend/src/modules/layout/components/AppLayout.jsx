import { Outlet } from "react-router-dom";
import Header from "./Header.jsx";
import Sidebar from "./Sidebar.jsx";

// The common page frame: header on top, sidebar on the left, page content on the right.
export default function AppLayout() {
  return (
    <div className="app">
      <Header />
      <div className="body">
        <Sidebar />
        <main className="main">
          {/* Outlet is where the current page (Chat or Documents) is shown. */}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
