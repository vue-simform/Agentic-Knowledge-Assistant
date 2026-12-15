import { tool } from "langchain";
import { z } from "zod";
import { getVectorStore } from "../vectorStore.js";
import { wrapUntrusted } from "../../guardrails/untrusted.js";

// Formats the found passages as numbered text (with the file name) for the AI to read.
// The text comes from uploaded files, so it is marked as untrusted data (see guardrails/untrusted.js).
export function formatPassages(docs) {
  const body = docs.map((d, i) => `[${i + 1}] (source: ${d.metadata?.source ?? "unknown"})\n${d.pageContent}`).join("\n\n");
  return wrapUntrusted("documents", body);
}

// A tool the AI can call to search the uploaded documents.
export const retrieverTool = tool(
  // This function runs when the AI decides to use the tool.
  async ({ query }) => {
    // Find the 4 text chunks whose meaning is closest to the query.
    const docs = await getVectorStore().similaritySearch(query, 4);
    if (!docs.length) return "No relevant passages found in the uploaded documents.";
    return formatPassages(docs);
  },
  {
    name: "search_documents", // The name the AI uses to call this tool.
    // The AI reads this description to decide WHEN to use the tool.
    description:
      "Search the user's uploaded documents (knowledge base) and return the most relevant passages. Use this for any question that may be answered by the uploaded documents.",
    // The input the AI must provide: a search query string.
    schema: z.object({ query: z.string().describe("The search query") }),
  }
);
