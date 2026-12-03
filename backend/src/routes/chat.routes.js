import { Router } from "express";
import { chat } from "../controllers/chat.controller.js";

const router = Router();
router.post("/", chat); // POST /api/chat -> ask the AI a question.
export default router;
