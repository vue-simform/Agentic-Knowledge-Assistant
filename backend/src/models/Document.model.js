import mongoose from "mongoose";

// Describes what a "document" record looks like in MongoDB.
// (This stores info ABOUT the file; the file's text lives in the chunks collection.)
const documentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true }, // Original file name.
    mimeType: String, // File type, e.g. "application/pdf".
    size: Number, // File size in bytes.
    chunkCount: { type: Number, default: 0 }, // How many text pieces were created.
    // processing = still being handled, ready = searchable, failed = something went wrong.
    status: { type: String, enum: ["processing", "ready", "failed"], default: "processing" },
    error: String, // Error message if status is "failed".
  },
  { timestamps: true } // Automatically adds createdAt and updatedAt.
);

export const DocumentModel = mongoose.model("Document", documentSchema);
