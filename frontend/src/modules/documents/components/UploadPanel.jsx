import { useState } from "react";

// Only these file types can be uploaded (the backend checks this too).
const ALLOWED = [".pdf", ".txt", ".md"];

// A drag-and-drop / click-to-browse box where the user picks a file to upload.
export default function UploadPanel({ onUpload, uploading }) {
  const [dragging, setDragging] = useState(false); // True while a file is being dragged over the box.

  // Uploads the file only if it exists and has an allowed extension.
  const pick = (file) => {
    if (file && ALLOWED.some((ext) => file.name.toLowerCase().endsWith(ext))) onUpload(file);
  };

  // Runs when the user selects a file from the picker.
  const handleChange = (e) => {
    pick(e.target.files?.[0]); // Take the first selected file.
    e.target.value = ""; // Reset so the same file can be chosen again later.
  };

  // Runs when the user drops a file onto the box.
  const handleDrop = (e) => {
    e.preventDefault(); // Stop the browser from opening the file.
    setDragging(false);
    if (!uploading) pick(e.dataTransfer.files?.[0]); // Ignore drops while another upload is running.
  };

  return (
    <label
      // preventDefault is needed here, otherwise the browser would not allow dropping on the box.
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={`mb-5 flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${
        uploading ? "cursor-wait" : "cursor-pointer"
      } ${
        dragging
          ? "border-indigo-500 bg-indigo-50"
          : "border-slate-300 bg-white hover:border-indigo-400 hover:bg-indigo-50/40"
      }`}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
        {/* A spinner while uploading, otherwise an upload arrow. */}
        {uploading ? (
          <svg className="h-6 w-6 animate-spin" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
            <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" />
          </svg>
        )}
      </div>
      <p className="text-sm font-medium text-slate-800">
        {uploading ? "Uploading & embedding…" : "Click to upload or drag and drop"}
      </p>
      <p className="text-xs text-slate-500">PDF, TXT or MD · up to 10 MB</p>
      {/* The real file input is hidden; clicking the label opens the file picker. */}
      <input type="file" accept=".pdf,.txt,.md" onChange={handleChange} disabled={uploading} hidden />
    </label>
  );
}
