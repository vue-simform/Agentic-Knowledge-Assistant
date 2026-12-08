import UploadPanel from "../components/UploadPanel.jsx";
import DocumentList from "../components/DocumentList.jsx";
import { useDocuments } from "../hooks/useDocuments.js";

// The documents screen: upload area, error message, and the list of files.
export default function DocumentsPage() {
  const { documents, loading, uploading, error, upload, remove } = useDocuments();
  return (
    <div className="mx-auto max-w-3xl">
      <h2 className="text-2xl font-semibold text-slate-900">Documents</h2>
      <p className="mb-5 mt-1 text-sm text-slate-500">
        Upload files the assistant can search and answer questions from.
      </p>
      <UploadPanel onUpload={upload} uploading={uploading} />
      {/* Only shown when there is an error. */}
      {error && (
        <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      )}
      {loading ? <p className="text-sm text-slate-500">Loading…</p> : <DocumentList documents={documents} onDelete={remove} />}
    </div>
  );
}
