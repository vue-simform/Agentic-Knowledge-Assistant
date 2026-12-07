import ChatWindow from "../components/ChatWindow.jsx";
import InputBox from "../components/InputBox.jsx";
import ConversationList from "../components/ConversationList.jsx";
import { useChat } from "../hooks/useChat.js";

export default function ChatPage() {
  const { messages, conversations, conversationId, loading, send, newChat, selectConversation, removeConversation } =
    useChat();
  return (
    <div className="chat-layout">
      <ConversationList
        conversations={conversations}
        activeId={conversationId}
        onSelect={selectConversation}
        onNew={newChat}
        onDelete={removeConversation}
      />
      <div className="chat-page">
        <ChatWindow messages={messages} loading={loading} />
        <InputBox onSend={send} disabled={loading} />
      </div>
    </div>
  );
}
