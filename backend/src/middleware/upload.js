// multer handles file uploads (multipart/form-data) in Express.
import multer from "multer";
import os from "node:os";
import path from "node:path";

// Only these file types may be uploaded.
const ALLOWED = [".pdf", ".txt", ".md"];

export const upload = multer({
  // Save uploads temporarily in the system temp folder (deleted after processing).
  dest: path.join(os.tmpdir(), "agentic-rag-uploads"),
  limits: { fileSize: 10 * 1024 * 1024 }, // Max file size: 10 MB.
  // Runs for every file to decide whether to accept it.
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase(); // e.g. ".pdf"
    if (ALLOWED.includes(ext)) return cb(null, true); // Accept the file.
    // Reject with a 400 error and a friendly message.
    cb(Object.assign(new Error("Only PDF, TXT and MD files are allowed"), { status: 400 }));
  },
});
