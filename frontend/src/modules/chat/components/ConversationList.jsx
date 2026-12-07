export default function ConversationList({ conversations, activeId, onSelect, onNew, onDelete }) {
  return (
    <aside className="conv-list">
      <button onClick={onNew}>+ New chat</button>
      <ul>
        {conversations.map((c) => (
          <li key={c._id} className={c._id === activeId ? "active" : ""}>
            <span className="title" onClick={() => onSelect(c._id)} title={c.title}>
              {c.title}
            </span>
            <button className="del" aria-label="Delete conversation" onClick={() => onDelete(c._id)}>
              ×
            </button>
          </li>
        ))}
        {!conversations.length && <li className="muted">No conversations yet</li>}
      </ul>
    </aside>
  );
}
