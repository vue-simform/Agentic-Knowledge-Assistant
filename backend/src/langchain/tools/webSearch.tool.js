import { tool } from "langchain";
import { z } from "zod";
import { TavilySearch } from "@langchain/tavily";
import { env } from "../../config/env.js";

let tavily;
function getTavily() {
  if (!tavily) tavily = new TavilySearch({ tavilyApiKey: env.tavilyApiKey, maxResults: 4, includeAnswer: true });
  return tavily;
}

function format(res) {
  if (typeof res === "string") return res;
  const lines = [];
  if (res.answer) lines.push(`Summary: ${res.answer}`);
  for (const r of res.results ?? []) lines.push(`- ${r.title}: ${String(r.content ?? "").slice(0, 400)} (${r.url})`);
  return lines.join("\n");
}

export const webSearchTool = tool(
  async ({ query }) => {
    if (!env.tavilyApiKey) {
      return "Web search is not configured (TAVILY_API_KEY is missing). Tell the user you cannot search the web right now.";
    }
    try {
      const out = format(await getTavily().invoke({ query }));
      return out.trim() || "The web search returned no results.";
    } catch (err) {
      console.error("[web_search]", err.message);
      return "Web search is currently unavailable (the search service returned an error). Tell the user you could not search the web.";
    }
  },
  {
    name: "web_search",
    description:
      "Search the public web for current or general-knowledge information that is NOT in the uploaded documents or the database, e.g. recent news, latest versions, public facts. Do not use for company documents or business data.",
    schema: z.object({ query: z.string().describe("The web search query") }),
  }
);
