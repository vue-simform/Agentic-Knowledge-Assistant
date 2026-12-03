// One chat message. The role ("user" or "assistant") decides its style/side;
// the extra "error" class makes failed messages red.
export default function MessageBubble({ message }) {
  return (
    <div className={`bubble ${message.role}${message.isError ? " error" : ""}`}>
      <div className="content">{message.content}</div>
    </div>
  );
}
