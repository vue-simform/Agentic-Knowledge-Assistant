import { Router } from "express";
import * as ctrl from "../controllers/chat.controller.js";
import { createChatLimiter } from "../middleware/rateLimit.js";

// Routes for asking questions (mounted at /api/chat).
const router = Router();
router.use(createChatLimiter()); // Limit how fast one user can send questions.
router.post("/", ctrl.chat); // Normal request: the full answer comes back at once.
router.post("/stream", ctrl.chatStream); // Streaming request: the answer arrives piece by piece.
export default router;
