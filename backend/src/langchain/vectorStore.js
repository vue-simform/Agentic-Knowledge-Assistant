import mongoose from "mongoose";
// Saves text + vectors in MongoDB Atlas and searches by meaning.
import { MongoDBAtlasVectorSearch } from "@langchain/mongodb";
import { getEmbeddings } from "./embeddings.js";
import { env } from "../config/env.js";

let store; // Cached so we only create it once.

// Lazy: returns the chunks collection once mongoose is connected.
export function getChunksCollection() {
  return mongoose.connection.db.collection(env.chunksCollection);
}

// Returns the vector store, creating it the first time it is needed.
export function getVectorStore() {
  if (!store) {
    store = new MongoDBAtlasVectorSearch(getEmbeddings(), {
      collection: getChunksCollection(),
      indexName: env.vectorIndexName, // Atlas index used for the search.
      textKey: "text", // Field that stores the chunk text.
      embeddingKey: "embedding", // Field that stores the vector.
    });
  }
  return store;
}
