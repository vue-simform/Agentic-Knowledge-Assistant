import { z } from "zod";
import { ask } from "../services/chat.service.js";

// Validation rule: the request body must have a "message" that is a non-empty string.
const bodySchema = z.object({ message: z.string().trim().min(1) });

// Handles POST /api/chat: takes the user's question and returns the AI answer.
export async function chat(req, res) {
  // safeParse checks the body without throwing an error if it is invalid.
  const parsed = bodySchema.safeParse(req.body);
  // 400 = "Bad Request": the client sent something wrong.
  if (!parsed.success) return res.status(400).json({ error: "message is required" });
  // Ask the AI and send back { answer, sources }.
  res.json(await ask(parsed.data.message));
}
