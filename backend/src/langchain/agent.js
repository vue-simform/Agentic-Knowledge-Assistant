// An "agent" is an AI that can decide to use tools (like searching documents) before answering.
import { createAgent } from "langchain";
import { getLlm } from "./llm.js";
import { tools } from "./tools/index.js";
import { SYSTEM_PROMPT } from "./prompts/system.prompt.js";
import { agentLimits } from "../guardrails/limits.js";

let agent; // Cached so we only build the agent once.

// Returns the agent, creating it the first time it is needed.
export function getAgent() {
  // `middleware` adds guardrails around the agent: here, limits on how many steps one question may take.
  if (!agent) agent = createAgent({ model: getLlm(), tools, systemPrompt: SYSTEM_PROMPT, middleware: agentLimits() });
  return agent;
}
