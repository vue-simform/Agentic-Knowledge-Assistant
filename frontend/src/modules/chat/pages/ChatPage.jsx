import ChatWindow from "../components/ChatWindow.jsx";
import InputBox from "../components/InputBox.jsx";
import { useChat } from "../hooks/useChat.js";

// The chat screen: message list on top, input box at the bottom.
export default function ChatPage() {
  const { messages, loading, send } = useChat();
  return (
    <div className="chat-page">
      <ChatWindow messages={messages} loading={loading} />
      {/* Disable the input while the AI is answering. */}
      <InputBox onSend={send} disabled={loading} />
    </div>
  );
}
