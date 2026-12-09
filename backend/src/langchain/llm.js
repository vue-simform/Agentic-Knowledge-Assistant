// The LLM (Large Language Model) is the AI that writes the answers.
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { env } from "../config/env.js";

let llm; // Cached so we only create it once.
// Lazy so the server can boot (and /health work) before GOOGLE_API_KEY is set.
export function getLlm() {
  // temperature 0.2 = low creativity, so answers stay focused and factual.
  // maxRetries 2: retry briefly on rate limits, but fail fast instead of making the user wait minutes.
  if (!llm)
    llm = new ChatGoogleGenerativeAI({ model: env.chatModel, apiKey: env.googleApiKey, temperature: 0.2, maxRetries: 2 });
  return llm;
}
