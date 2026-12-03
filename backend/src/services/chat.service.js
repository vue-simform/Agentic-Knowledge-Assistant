import { getAgent } from "../langchain/agent.js";

// The AI's message content can be a plain string OR a list of parts.
// This helper always returns it as one plain string.
const textOf = (content) =>
  typeof content === "string"
    ? content
    : (content ?? []).map((p) => (typeof p === "string" ? p : p.text ?? "")).join("");

// Sends the user's question to the AI agent and returns { answer, sources }.
export async function ask(message) {
  // The agent may search documents several times before it replies.
  const result = await getAgent().invoke({ messages: [{ role: "user", content: message }] });
  const messages = result.messages; // Full conversation, including tool calls.
  // The last message is the AI's final answer.
  const answer = textOf(messages[messages.length - 1].content);

  // Collect sources from search_documents tool results
  // A Set automatically removes duplicate file names.
  const sources = new Set();
  for (const m of messages) {
    if (m.name === "search_documents" || m.type === "tool") {
      // Find every "(source: file.pdf)" in the tool output and save the file name.
      for (const match of textOf(m.content).matchAll(/\(source: ([^)]+)\)/g)) sources.add(match[1]);
    }
  }
  return { answer, sources: [...sources] };
}
