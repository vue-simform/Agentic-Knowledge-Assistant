import mongoose from "mongoose";

// Info ABOUT an uploaded file (its text lives in the chunks collection).
const documentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true }, // Original file name.
    mimeType: String, // File type, e.g. "application/pdf".
    size: Number, // File size in bytes.
    chunkCount: { type: Number, default: 0 }, // How many text pieces were created.
    // processing, ready (searchable) or failed.
    status: { type: String, enum: ["processing", "ready", "failed"], default: "processing" },
    error: String, // Error message if status is "failed".
  },
  { timestamps: true } // Automatically adds createdAt and updatedAt.
);

export const DocumentModel = mongoose.model("Document", documentSchema);
