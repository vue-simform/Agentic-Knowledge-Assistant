import fs from "node:fs/promises";
import { DocumentModel } from "../models/Document.model.js";
import { ingestFile } from "../langchain/ingest.js";
import { getChunksCollection } from "../langchain/vectorStore.js";

// Saves a record for the uploaded file, then makes its content searchable.
export async function ingestUpload(file) {
  // Create the database record first (status starts as "processing").
  const doc = await DocumentModel.create({
    name: file.originalname,
    mimeType: file.mimetype,
    size: file.size,
  });
  try {
    // Read, split, embed and store the file's text.
    const chunkCount = await ingestFile({
      filePath: file.path,
      mimeType: file.mimetype,
      originalName: file.originalname,
      documentId: doc._id,
    });
    doc.chunkCount = chunkCount;
    doc.status = "ready";
  } catch (err) {
    // Remember that it failed (and why), then pass the error on.
    doc.status = "failed";
    doc.error = err.message;
    await doc.save();
    throw err;
  } finally {
    // Always delete the temporary upload, whether it worked or not.
    // .catch(() => {}) ignores errors if the file is already gone.
    await fs.unlink(file.path).catch(() => {});
  }
  await doc.save(); // Save the "ready" status and chunk count.
  return doc;
}

// Returns all documents, newest first.
export const listDocuments = () => DocumentModel.find().sort({ createdAt: -1 });

// Deletes a document AND all of its text chunks. Returns null if not found.
export async function deleteDocument(id) {
  const doc = await DocumentModel.findByIdAndDelete(id);
  if (!doc) return null;
  // Remove the document's chunks too, so they don't show up in searches.
  await getChunksCollection().deleteMany({ documentId: String(id) });
  return doc;
}
