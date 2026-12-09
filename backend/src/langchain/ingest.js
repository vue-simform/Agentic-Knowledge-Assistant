// Ingestion = getting a file ready for searching: read it, cut it up, and store it as vectors.
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import fs from "node:fs/promises";
import { Document } from "@langchain/core/documents";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { getVectorStore } from "./vectorStore.js";

// Cuts long text into pieces of ~1000 characters.
// The 200-character overlap keeps sentences from losing context at the cut points.
const splitter = new RecursiveCharacterTextSplitter({ chunkSize: 1000, chunkOverlap: 200 });

// Reads a file from disk and returns it as a list of LangChain "documents".
async function loadDocs(filePath, mimeType, originalName) {
  // PDFs need a special loader to extract their text.
  if (mimeType === "application/pdf" || originalName.toLowerCase().endsWith(".pdf")) {
    return new PDFLoader(filePath, { splitPages: false }).load(); // splitPages: false = one document for the whole PDF.
  }
  // For .txt and .md files we can simply read the text.
  const text = await fs.readFile(filePath, "utf8");
  return [new Document({ pageContent: text, metadata: { source: originalName } })];
}

/** load -> split -> embed -> store. Returns number of chunks stored. */
export async function ingestFile({ filePath, mimeType, originalName, documentId }) {
  const docs = await loadDocs(filePath, mimeType, originalName); // 1. Read the file.
  const chunks = await splitter.splitDocuments(docs); // 2. Cut it into small pieces.
  // Keep only the text, and tag each piece with its document id and file name
  // (the id lets us delete the pieces later; the name is shown as the source).
  const prepared = chunks.map((c) => ({
    pageContent: c.pageContent,
    metadata: { documentId: String(documentId), source: originalName },
  }));
  // If the file had no readable text (e.g. a scanned PDF), stop with an error.
  if (!prepared.length) throw new Error("No text could be extracted from the file");
  // 3 & 4. Turn each piece into a vector and save it in MongoDB.
  await getVectorStore().addDocuments(prepared);
  return prepared.length;
}
