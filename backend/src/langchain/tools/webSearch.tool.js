// Tool: searches the internet (news, latest versions, facts).
import { tool } from "langchain";
import { z } from "zod";
// Tavily is a search service built for AI apps.
import { TavilySearch } from "@langchain/tavily";
import { env } from "../../config/env.js";
import { wrapUntrusted } from "../../guardrails/untrusted.js";

let tavily; // Cached so we only create it once.
// Returns the Tavily client, creating it the first time it is needed.
function getTavily() {
  // 4 results keeps it short; includeAnswer adds a one-line summary.
  if (!tavily) tavily = new TavilySearch({ tavilyApiKey: env.tavilyApiKey, maxResults: 4, includeAnswer: true });
  return tavily;
}

// Turns Tavily's response into text; results are marked untrusted.
export function formatWebResults(res) {
  if (typeof res === "string") return res; // Already text (e.g. an error message), use it as is.
  const lines = [];
  if (res.answer) lines.push(`Summary: ${res.answer}`);
  // One line per result: title, the first 400 characters of its content, and the link.
  for (const r of res.results ?? []) lines.push(`- ${r.title}: ${String(r.content ?? "").slice(0, 400)} (${r.url})`);
  return lines.length ? wrapUntrusted("web", lines.join("\n")) : "";
}

export const webSearchTool = tool(
  // Runs when the AI calls the tool with { query }.
  async ({ query }) => {
    // Without an API key we can't search, so tell the AI to explain that to the user.
    if (!env.tavilyApiKey) {
      return "Web search is not configured (TAVILY_API_KEY is missing). Tell the user you cannot search the web right now.";
    }
    try {
      const out = formatWebResults(await getTavily().invoke({ query }));
      return out.trim() || "The web search returned no results.";
    } catch (err) {
      // Don't crash if search fails: log it and let the AI explain.
      console.error("[web_search]", err.message);
      return "Web search is currently unavailable (the search service returned an error). Tell the user you could not search the web.";
    }
  },
  {
    name: "web_search", // The name the AI uses to call this tool.
    // The AI reads this description to decide WHEN to use the tool.
    description:
      "Search the public web for current or general-knowledge information that is NOT in the uploaded documents or the database, e.g. recent news, latest versions, public facts. Do not use for company documents or business data.",
    // The input the AI must provide: a search query string.
    schema: z.object({ query: z.string().describe("The web search query") }),
  }
);
