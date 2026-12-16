// Main chat logic: load conversation, run the agent, save the result.
import mongoose from "mongoose";
import { getAgent } from "../langchain/agent.js";
import { Conversation } from "../models/Conversation.model.js";
import { textOf } from "../utils/text.js";
import { stripWrapper } from "../guardrails/untrusted.js";
import { withDeadline, agentRunConfig } from "../guardrails/limits.js";
import { redactPII, createRedactor } from "../guardrails/outputGuard.js";
import { env } from "../config/env.js";

const HISTORY_LIMIT = 20; // last N messages sent to the agent
const OUTPUT_PREVIEW = 300; // how much of each tool result we keep for the "steps" view

// Error with an HTTP status for the error handler.
const httpError = (status, message) => Object.assign(new Error(message), { status });
// Cuts text to n characters and adds "…" if it was longer.
const clip = (s, n) => (s.length > n ? `${s.slice(0, n)}…` : s);

// Finds the conversation with this id, or starts a new one when no id is given.
async function loadOrCreate(conversationId, firstMessage) {
  if (!conversationId) {
    // New conversation: the first 60 characters of the question become its title.
    return Conversation.create({ title: firstMessage.slice(0, 60) });
  }
  // 400 if the id is not a valid MongoDB id, 404 if no such conversation exists.
  if (!mongoose.isValidObjectId(conversationId)) throw httpError(400, "Invalid conversationId");
  const conv = await Conversation.findById(conversationId);
  if (!conv) throw httpError(404, "Conversation not found");
  return conv;
}

// Validates the id and loads/creates the conversation (400/404 before streaming).
export const prepare = (message, conversationId) => loadOrCreate(conversationId, message);

// Runs the agent, reports progress via emit(event, data), saves the exchange. Times out after env.requestTimeoutMs.
export async function run(conv, message, emit = () => {}, signal) {
  const deadline = withDeadline(signal, env.requestTimeoutMs);
  try {
    return await runAgent(conv, message, emit, deadline.signal);
  } catch (err) {
    // The timer (not Stop) cancelled it: report a timeout.
    if (deadline.timedOut()) throw Object.assign(new Error("The request took too long"), { name: "TimeoutError" });
    throw err;
  }
}

// The real work of run(): streams the agent's answer and saves the exchange.
async function runAgent(conv, message, emit, signal) {
  // Give the agent the recent messages so it understands follow-up questions.
  const history = conv.messages.slice(-HISTORY_LIMIT).map(({ role, content }) => ({ role, content }));

  // Stream "messages" (answer tokens) and "updates" (finished steps); `signal` = Stop.
  const stream = await getAgent().stream(
    { messages: [...history, { role: "user", content: message }] },
    { streamMode: ["messages", "updates"], signal, ...agentRunConfig() }
  );

  const steps = new Map(); // tool call id -> step
  const sources = new Set(); // names of the documents the answer came from (a Set avoids duplicates)
  let streamed = ""; // text of the current model turn
  let answer = ""; // the final answer text
  const redactor = createRedactor(); // hides emails/phones/card numbers in the text we send out

  // Each item from the stream is a [mode, data] pair.
  for await (const [mode, data] of stream) {
    if (mode === "messages") {
      // Token-by-token output from the model.
      const [chunk, meta] = data;
      // Ignore anything that is not text written by the AI model itself.
      if (meta?.langgraph_node !== "model_request" || chunk.type !== "ai") continue;
      const text = textOf(chunk.content);
      if (text) {
        streamed += text;
        const safe = redactor.push(text); // private values are hidden; a few characters are held back
        if (safe) emit("token", { text: safe }); // Send this piece to the browser right away.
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
          redactor.reset();
          // Tell the browser about each tool that is about to run.
          for (const call of m.tool_calls) {
            const step = { id: call.id, name: call.name, args: call.args, status: "running" };
            steps.set(call.id, step);
            emit("step", { ...step }); // a copy: `step` is updated again when the tool finishes
          }
        } else if (node === "model_request") {
          // The model replied without calling a tool: this is the final answer.
          answer = redactPII(textOf(m.content).trim());
        } else if (node === "tools" && m.type === "tool") {
          // A tool finished and returned its result.
          const output = textOf(m.content);
          if (m.name === "search_documents") {
            // Collect the file names from "(source: name)" in the result.
            for (const match of output.matchAll(/\(source: ([^)]+)\)/g)) sources.add(match[1]);
          }
          // Find the step that was started earlier and mark it as finished.
          const step = steps.get(m.tool_call_id);
          if (step) {
            step.status = m.status === "error" ? "error" : "done";
            step.output = clip(redactPII(stripWrapper(output)), OUTPUT_PREVIEW); // without the <untrusted_data> tags, private data hidden
            emit("step", { ...step }); // a copy, so later changes to `step` don't affect what was sent
          }
        }
      }
    }
  }

  // Send the characters that were held back at the end of the answer.
  const rest = redactor.flush();
  if (rest) emit("token", { text: rest });

  // Final answer, else streamed text, else a default message.
  answer ||= redactPII(streamed.trim()) || "Sorry, I could not produce an answer.";
  const stepList = [...steps.values()]; // Map -> plain array

  // Save both the question and the answer (with the tools used) in the database.
  conv.messages.push({ role: "user", content: message }, { role: "assistant", content: answer, steps: stepList });
  await conv.save();

  return { answer, sources: [...sources], steps: stepList, conversationId: String(conv._id) };
}

/** Non-streaming version: waits for the whole answer. */
export async function ask(message, conversationId) {
  const conv = await prepare(message, conversationId);
  return run(conv, message);
}

// 50 latest conversations (title and date only, for the sidebar).
export const listConversations = () =>
  Conversation.find().select("title updatedAt").sort({ updatedAt: -1 }).limit(50).lean();

// Returns one conversation with all its messages.
export async function getConversation(id) {
  if (!mongoose.isValidObjectId(id)) throw httpError(400, "Invalid conversation id");
  const conv = await Conversation.findById(id).lean();
  if (!conv) throw httpError(404, "Conversation not found");
  return conv;
}

// Deletes a conversation. Returns null if it does not exist.
export async function deleteConversation(id) {
  if (!mongoose.isValidObjectId(id)) throw httpError(400, "Invalid conversation id");
  return Conversation.findByIdAndDelete(id);
}
