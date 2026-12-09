import { Router } from "express";
import chatRoutes from "./chat.routes.js";
import documentsRoutes from "./documents.routes.js";
import conversationsRoutes from "./conversations.routes.js";

// Combines all route files into one router (mounted at /api in app.js).
const router = Router();
// Simple endpoint to check that the server is running.
router.get("/health", (_req, res) => res.json({ status: "ok" }));
router.use("/chat", chatRoutes); // /api/chat/...
router.use("/documents", documentsRoutes); // /api/documents/...
router.use("/conversations", conversationsRoutes); // /api/conversations/...
export default router;
