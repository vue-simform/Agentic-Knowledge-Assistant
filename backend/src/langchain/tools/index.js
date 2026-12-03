import { retrieverTool } from "./retriever.tool.js";

// The list of tools the AI agent is allowed to use.
// Phase 1: retriever only. DB / web search / calculator tools are added in later phases.
export const tools = [retrieverTool];
