// Embeddings turn text into lists of numbers so we can search by meaning.
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { env } from "../config/env.js";

let embeddings; // Cached so we only create it once.

// Returns the embeddings helper, creating it the first time it is needed.
export function getEmbeddings() {
  if (!embeddings) {
    embeddings = new GoogleGenerativeAIEmbeddings({
      model: env.embeddingModel,
      apiKey: env.googleApiKey,
      outputDimensionality: env.embeddingDimensions, // How long each number list is.
    });
  }
  return embeddings;
}
