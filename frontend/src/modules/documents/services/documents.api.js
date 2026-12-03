import { apiClient } from "../../../shared/services/apiClient.js";

// Get the list of all uploaded documents.
export const fetchDocuments = () => apiClient.get("/documents").then((r) => r.data);

// Upload a file. Files must be sent as FormData (not JSON).
export const uploadDocument = (file) => {
  const form = new FormData();
  form.append("file", file); // "file" must match the field name the backend expects.
  return apiClient.post("/documents", form).then((r) => r.data);
};

// Delete one document by its id.
export const deleteDocument = (id) => apiClient.delete(`/documents/${id}`).then((r) => r.data);
