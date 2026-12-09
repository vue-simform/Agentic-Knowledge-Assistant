// Loads variables from the .env file into process.env.
import "dotenv/config";

// These two settings are mandatory for the app to work.
const required = ["MONGODB_URI", "GOOGLE_API_KEY"];
// Find which required settings are not set.
const missing = required.filter((k) => !process.env[k]);
if (missing.length) {
  // Only warn (don't crash) so the server can still start.
  console.warn(`[env] Missing environment variables: ${missing.join(", ")}`);
}

// One central place for all settings. The value after || is the default
// that is used when the variable is not set in .env.
export const env = {
  port: Number(process.env.PORT) || 5000, // Port the server listens on.
  mongodbUri: process.env.MONGODB_URI, // MongoDB connection string.
  googleApiKey: process.env.GOOGLE_API_KEY, // Key for Google Gemini AI.
  tavilyApiKey: process.env.TAVILY_API_KEY, // Key for Tavily (the web search service).
  dbName: process.env.MONGODB_DB_NAME || "agentic_rag", // Database name.
  chatModel: process.env.GEMINI_CHAT_MODEL || "gemini-3.5-flash-lite", // AI model that writes answers.
  embeddingModel: process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-001", // Model that turns text into numbers (vectors).
  embeddingDimensions: Number(process.env.EMBEDDING_DIMENSIONS) || 768, // Length of each vector.
  chunksCollection: "chunks", // MongoDB collection that stores the text pieces.
  vectorIndexName: process.env.VECTOR_INDEX_NAME || "vector_index", // Name of the Atlas search index.
};
