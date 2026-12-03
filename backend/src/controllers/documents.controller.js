import * as svc from "../services/ingestion.service.js";

// POST /api/documents: save an uploaded file and prepare it for searching.
export async function upload(req, res) {
  // req.file is filled in by the multer middleware; missing means no file was sent.
  if (!req.file) return res.status(400).json({ error: "file is required" });
  // 201 = "Created".
  res.status(201).json(await svc.ingestUpload(req.file));
}

// GET /api/documents: return all uploaded documents.
// (_req is unused, the underscore is a hint that we ignore it.)
export async function list(_req, res) {
  res.json(await svc.listDocuments());
}

// DELETE /api/documents/:id: remove a document and its stored text chunks.
export async function remove(req, res) {
  const doc = await svc.deleteDocument(req.params.id);
  // 404 = "Not Found": no document with that id.
  if (!doc) return res.status(404).json({ error: "Document not found" });
  res.json({ ok: true });
}
