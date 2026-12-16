// Reads the HTTP request, calls the service, sends the response (zod checks input).
import { z } from "zod";
import * as svc from "../services/chat.service.js";
import { friendlyError } from "../utils/friendlyError.js";
import { checkInput } from "../guardrails/inputGuard.js";

// Longest message a user may send (the frontend uses the same limit).
export const MAX_MESSAGE_LENGTH = 4000;

// Rules for the request body: a non-empty message, and an optional conversation id.
const bodySchema = z.object({
  message: z.string().trim().min(1).max(MAX_MESSAGE_LENGTH),
  conversationId: z.string().nullish(), // Empty for a brand new conversation.
});

// Returns the parsed body, or sends a 400 and returns null.
function parseBody(req, res) {
  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) {
    // 400 = "Bad Request": tell the user which field was wrong and why.
    res.status(400).json({ error: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") });
    return null;
  }
  // Guardrail: block prompt-injection messages before they reach the AI.
  const check = checkInput(parsed.data.message);
  if (!check.ok) {
    // Log the matched rule, not the message text.
    console.warn(`[guardrail] blocked message (${check.reason}) from ${req.ip}`);
    res.status(400).json({ error: check.message, code: "input_blocked" });
    return null;
  }
  return parsed.data;
}

// POST /api/chat: ask a question and get the whole answer in one response.
export async function chat(req, res) {
  const body = parseBody(req, res);
  if (!body) return; // The 400 response was already sent.
  res.json(await svc.ask(body.message, body.conversationId ?? undefined));
}

// POST /api/chat/stream: SSE events meta, token, reset, step, done, error.
export async function chatStream(req, res) {
  const body = parseBody(req, res);
  if (!body) return;
  // Thrown before streaming starts, so these are normal JSON errors.
  const conv = await svc.prepare(body.message, body.conversationId ?? undefined);

  // These headers tell the browser "this is a live stream, keep the connection open".
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no", // stop proxies (e.g. nginx) from buffering the stream
  });

  // If the browser disconnects mid-answer, cancel the agent run.
  const abort = new AbortController();
  res.on("close", () => {
    if (!res.writableFinished) abort.abort();
  });

  // Sends one SSE event.
  const emit = (event, data) => {
    if (!res.writableEnded) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  try {
    emit("meta", { conversationId: String(conv._id) }); // Tell the browser which conversation this is.
    emit("done", await svc.run(conv, body.message, emit, abort.signal)); // Run the agent, then send the final result.
  } catch (err) {
    // If we aborted on purpose (user pressed Stop), there is nothing to report.
    if (!abort.signal.aborted) {
      console.error("[chat stream error]", err);
      emit("error", { message: friendlyError(err).message });
    }
  } finally {
    res.end(); // Always close the stream.
  }
}

// GET /api/conversations: list the recent conversations (for the sidebar).
export async function list(_req, res) {
  res.json(await svc.listConversations());
}

// GET /api/conversations/:id: return one conversation with all its messages.
export async function get(req, res) {
  res.json(await svc.getConversation(req.params.id));
}

// DELETE /api/conversations/:id: delete one conversation.
export async function remove(req, res) {
  const deleted = await svc.deleteConversation(req.params.id);
  if (!deleted) return res.status(404).json({ error: "Conversation not found" });
  res.json({ ok: true });
}
