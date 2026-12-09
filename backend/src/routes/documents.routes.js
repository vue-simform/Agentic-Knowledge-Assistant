import { Router } from "express";
import { upload } from "../middleware/upload.js";
import * as ctrl from "../controllers/documents.controller.js";

// Routes for uploaded documents (mounted at /api/documents).
const router = Router();
router.post("/", upload.single("file"), ctrl.upload); // Upload one file (form field named "file").
router.get("/", ctrl.list); // List all documents.
router.delete("/:id", ctrl.remove); // Delete the document with this id.
export default router;
