import { Router } from "express";
import * as ctrl from "../controllers/chat.controller.js";
import { createChatLimiter } from "../middleware/rateLimit.js";

const router = Router();
router.use(createChatLimiter());
router.post("/", ctrl.chat);
router.post("/stream", ctrl.chatStream);
export default router;
