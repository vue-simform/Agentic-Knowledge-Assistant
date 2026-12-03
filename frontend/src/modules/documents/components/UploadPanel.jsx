// A clickable box where the user picks a file to upload.
export default function UploadPanel({ onUpload, uploading }) {
  // Runs when the user selects a file.
  const handleChange = (e) => {
    const file = e.target.files?.[0]; // Take the first selected file.
    if (file) onUpload(file);
    e.target.value = ""; // Reset so the same file can be chosen again later.
  };
  return (
    <div className="card">
      <label className="upload">
        {uploading ? "Uploading & embedding…" : "Choose a PDF, TXT or MD file"}
        {/* The real file input is hidden; clicking the label opens the file picker. */}
        <input type="file" accept=".pdf,.txt,.md" onChange={handleChange} disabled={uploading} hidden />
      </label>
    </div>
  );
}
