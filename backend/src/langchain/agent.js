// An "agent" is an AI that can decide to use tools (like searching documents) before answering.
import { createAgent } from "langchain";
import { getLlm } from "./llm.js";
import { tools } from "./tools/index.js";
import { SYSTEM_PROMPT } from "./prompts/system.prompt.js";

let agent; // Cached so we only build the agent once.

// Returns the agent, creating it the first time it is needed.
export function getAgent() {
  if (!agent) agent = createAgent({ model: getLlm(), tools, systemPrompt: SYSTEM_PROMPT });
  return agent;
}
