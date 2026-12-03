import UploadPanel from "../components/UploadPanel.jsx";
import DocumentList from "../components/DocumentList.jsx";
import { useDocuments } from "../hooks/useDocuments.js";

// The documents screen: upload area, error message, and the list of files.
export default function DocumentsPage() {
  const { documents, loading, uploading, error, upload, remove } = useDocuments();
  return (
    <div>
      <h2>Documents</h2>
      <UploadPanel onUpload={upload} uploading={uploading} />
      {/* Only shown when there is an error. */}
      {error && <p className="error">{error}</p>}
      {loading ? <p className="muted">Loading…</p> : <DocumentList documents={documents} onDelete={remove} />}
    </div>
  );
}
