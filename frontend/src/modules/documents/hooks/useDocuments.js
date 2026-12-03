import { useCallback, useEffect, useState } from "react";
import { errorMessage } from "../../../shared/services/apiClient.js";
import * as api from "../services/documents.api.js";

// Custom hook that holds all the document logic (load, upload, delete).
export function useDocuments() {
  const [documents, setDocuments] = useState([]); // The list shown on screen.
  const [loading, setLoading] = useState(false); // True while loading the list.
  const [uploading, setUploading] = useState(false); // True while a file is uploading.
  const [error, setError] = useState(null); // Error message to display, if any.

  // Fetches the latest documents from the server.
  // useCallback keeps the same function between renders, so useEffect below runs only once.
  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setDocuments(await api.fetchDocuments());
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  // Load the list once when the page first opens.
  useEffect(() => {
    refresh();
  }, [refresh]);

  // Uploads a file, then reloads the list.
  const upload = async (file) => {
    setUploading(true);
    setError(null); // Clear any old error.
    try {
      await api.uploadDocument(file);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setUploading(false);
      refresh(); // Refresh even on failure, since a "failed" record may have been saved.
    }
  };

  // Deletes a document and removes it from the screen right away.
  const remove = async (id) => {
    try {
      await api.deleteDocument(id);
      setDocuments((d) => d.filter((x) => x._id !== id)); // Keep every document except the deleted one.
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  return { documents, loading, uploading, error, upload, remove };
}
