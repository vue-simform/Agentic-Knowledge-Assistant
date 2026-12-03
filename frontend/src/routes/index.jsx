import { Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "../modules/layout";
import { ChatPage } from "../modules/chat";
import { DocumentsPage } from "../modules/documents";

// Defines which page shows for which URL.
export default function AppRoutes() {
  return (
    <Routes>
      {/* Every page inside is wrapped by the shared layout (header + sidebar). */}
      <Route element={<AppLayout />}>
        {/* Visiting "/" redirects to the chat page. */}
        <Route path="/" element={<Navigate to="/chat" replace />} />
        <Route path="/chat" element={<ChatPage />} />
        <Route path="/documents" element={<DocumentsPage />} />
      </Route>
    </Routes>
  );
}
