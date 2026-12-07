import { Outlet } from "react-router-dom";
import Header from "./Header.jsx";
import Sidebar from "./Sidebar.jsx";

// The common page frame: header on top, sidebar on the left, page content on the right.
export default function AppLayout() {
  return (
    <div className="flex h-screen flex-col">
      <Header />
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <main className="min-w-0 flex-1 overflow-auto p-4 sm:p-6">
          {/* Outlet is where the current page (Chat or Documents) is shown. */}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
