import mongoose from "mongoose";
import { getAgent } from "../langchain/agent.js";
import { Conversation } from "../models/Conversation.model.js";
import { textOf } from "../utils/text.js";

const HISTORY_LIMIT = 20; // last N messages sent to the agent

const httpError = (status, message) => Object.assign(new Error(message), { status });

async function loadOrCreate(conversationId, firstMessage) {
  if (!conversationId) {
    return Conversation.create({ title: firstMessage.slice(0, 60) });
  }
  if (!mongoose.isValidObjectId(conversationId)) throw httpError(400, "Invalid conversationId");
  const conv = await Conversation.findById(conversationId);
  if (!conv) throw httpError(404, "Conversation not found");
  return conv;
}

export async function ask(message, conversationId) {
  const conv = await loadOrCreate(conversationId, message);

  const history = conv.messages.slice(-HISTORY_LIMIT).map(({ role, content }) => ({ role, content }));
  const result = await getAgent().invoke({ messages: [...history, { role: "user", content: message }] });

  const messages = result.messages;
  const answer = textOf(messages[messages.length - 1].content).trim() || "Sorry, I could not produce an answer.";

  // Collect document sources from search_documents tool results (kept in the API response)
  const sources = new Set();
  for (const m of messages) {
    if (m.type === "tool" && m.name === "search_documents") {
      for (const match of textOf(m.content).matchAll(/\(source: ([^)]+)\)/g)) sources.add(match[1]);
    }
  }

  conv.messages.push({ role: "user", content: message }, { role: "assistant", content: answer });
  await conv.save();

  return { answer, sources: [...sources], conversationId: String(conv._id) };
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
