import mongoose from "mongoose";
import { getAgent } from "../langchain/agent.js";
import { Conversation } from "../models/Conversation.model.js";
import { textOf } from "../utils/text.js";

const HISTORY_LIMIT = 20; // last N messages sent to the agent
const OUTPUT_PREVIEW = 300; // how much of each tool result we keep for the "steps" view

const httpError = (status, message) => Object.assign(new Error(message), { status });
const clip = (s, n) => (s.length > n ? `${s.slice(0, n)}…` : s);

async function loadOrCreate(conversationId, firstMessage) {
  if (!conversationId) {
    return Conversation.create({ title: firstMessage.slice(0, 60) });
  }
  if (!mongoose.isValidObjectId(conversationId)) throw httpError(400, "Invalid conversationId");
  const conv = await Conversation.findById(conversationId);
  if (!conv) throw httpError(404, "Conversation not found");
  return conv;
}

/** Validates the conversation id and loads (or creates) the conversation. Throws 400/404 before any streaming starts. */
export const prepare = (message, conversationId) => loadOrCreate(conversationId, message);

/**
 * Runs the agent and reports progress through `emit(event, data)`:
 *   "token"  { text }   – a piece of the answer
 *   "reset"  {}         – the text so far was just thinking-out-loud before a tool call; clear it
 *   "step"   { id, name, args, status, output? } – a tool started ("running") or finished ("done"/"error")
 * Saves the exchange to the conversation and returns the final result.
 */
export async function run(conv, message, emit = () => {}, signal) {
  const history = conv.messages.slice(-HISTORY_LIMIT).map(({ role, content }) => ({ role, content }));

  const stream = await getAgent().stream(
    { messages: [...history, { role: "user", content: message }] },
    { streamMode: ["messages", "updates"], signal }
  );

  const steps = new Map(); // tool call id -> step
  const sources = new Set();
  let streamed = ""; // text of the current model turn
  let answer = "";

  for await (const [mode, data] of stream) {
    if (mode === "messages") {
      // Token-by-token output from the model.
      const [chunk, meta] = data;
      if (meta?.langgraph_node !== "model_request" || chunk.type !== "ai") continue;
      const text = textOf(chunk.content);
      if (text) {
        streamed += text;
        emit("token", { text });
      }
      continue;
    }

    // "updates": a whole node finished (the model replied, or the tools ran).
    for (const [node, update] of Object.entries(data)) {
      for (const m of update?.messages ?? []) {
        if (node === "model_request" && m.tool_calls?.length) {
          // The model chose tools. Anything it said before that is not the answer.
          if (streamed) emit("reset", {});
          streamed = "";
          for (const call of m.tool_calls) {
            const step = { id: call.id, name: call.name, args: call.args, status: "running" };
            steps.set(call.id, step);
            emit("step", { ...step }); // a copy: `step` is updated again when the tool finishes
          }
        } else if (node === "model_request") {
          answer = textOf(m.content).trim();
        } else if (node === "tools" && m.type === "tool") {
          const output = textOf(m.content);
          if (m.name === "search_documents") {
            for (const match of output.matchAll(/\(source: ([^)]+)\)/g)) sources.add(match[1]);
          }
          const step = steps.get(m.tool_call_id);
          if (step) {
            step.status = m.status === "error" ? "error" : "done";
            step.output = clip(output, OUTPUT_PREVIEW);
            emit("step", { ...step }); // a copy: `step` is updated again when the tool finishes
          }
        }
      }
    }
  }

  answer ||= streamed.trim() || "Sorry, I could not produce an answer.";
  const stepList = [...steps.values()];

  conv.messages.push({ role: "user", content: message }, { role: "assistant", content: answer, steps: stepList });
  await conv.save();

  return { answer, sources: [...sources], steps: stepList, conversationId: String(conv._id) };
}

/** Non-streaming version: waits for the whole answer. */
export async function ask(message, conversationId) {
  const conv = await prepare(message, conversationId);
  return run(conv, message);
}

export const listConversations = () =>
  Conversation.find().select("title updatedAt").sort({ updatedAt: -1 }).limit(50).lean();

export async function getConversation(id) {
  if (!mongoose.isValidObjectId(id)) throw httpError(400, "Invalid conversation id");
  const conv = await Conversation.findById(id).lean();
  if (!conv) throw httpError(404, "Conversation not found");
  return conv;
}

export async function deleteConversation(id) {
  if (!mongoose.isValidObjectId(id)) throw httpError(400, "Invalid conversation id");
  return Conversation.findByIdAndDelete(id);
}
