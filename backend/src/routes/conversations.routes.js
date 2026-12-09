import { Router } from "express";
import * as ctrl from "../controllers/chat.controller.js";

// Routes for saved conversations (mounted at /api/conversations).
const router = Router();
router.get("/", ctrl.list); // List recent conversations.
router.get("/:id", ctrl.get); // Get one conversation with its messages.
router.delete("/:id", ctrl.remove); // Delete one conversation.
export default router;
