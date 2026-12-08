import { z } from "zod";
import * as svc from "../services/chat.service.js";

const bodySchema = z.object({
  message: z.string().trim().min(1),
  conversationId: z.string().nullish(),
});

export async function chat(req, res) {
  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") });
  res.json(await svc.ask(parsed.data.message, parsed.data.conversationId ?? undefined));
}

export async function list(_req, res) {
  res.json(await svc.listConversations());
}

export async function get(req, res) {
  res.json(await svc.getConversation(req.params.id));
}

export async function remove(req, res) {
  const deleted = await svc.deleteConversation(req.params.id);
  if (!deleted) return res.status(404).json({ error: "Conversation not found" });
  res.json({ ok: true });
}
