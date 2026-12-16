// The LLM (Large Language Model) is the AI that writes the answers.
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { env } from "../config/env.js";

let llm; // Cached so we only create it once.
// Lazy so the server can boot (and /health work) before GOOGLE_API_KEY is set.
export function getLlm() {
  // Low temperature = focused answers; 2 retries on rate limits, then fail fast.
  if (!llm)
    llm = new ChatGoogleGenerativeAI({ model: env.chatModel, apiKey: env.googleApiKey, temperature: 0.2, maxRetries: 2 });
  return llm;
}
