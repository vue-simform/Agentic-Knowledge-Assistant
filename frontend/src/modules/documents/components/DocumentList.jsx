// Shows each uploaded document with its status, and a Delete button.
export default function DocumentList({ documents, onDelete }) {
  // Friendly message when the list is empty.
  if (!documents.length) return <p className="muted">No documents uploaded yet.</p>;
  return (
    <ul className="doc-list">
      {documents.map((d) => (
        // "key" helps React track each item; _id is the unique MongoDB id.
        <li key={d._id}>
          <div>
            <strong>{d.name}</strong>
            <div className="muted">
              {/* Size is stored in bytes, so divide by 1024 to show KB. */}
              {d.status} · {d.chunkCount} chunks · {(d.size / 1024).toFixed(1)} KB
              {d.error ? ` · ${d.error}` : ""}
            </div>
          </div>
          <button onClick={() => onDelete(d._id)}>Delete</button>
        </li>
      ))}
    </ul>
  );
}
