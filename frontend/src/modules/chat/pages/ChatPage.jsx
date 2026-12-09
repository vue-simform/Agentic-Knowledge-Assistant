import ChatWindow from "../components/ChatWindow.jsx";
import InputBox from "../components/InputBox.jsx";
import ConversationList from "../components/ConversationList.jsx";
import { useChat } from "../hooks/useChat.js";

// The chat screen: history list on the left, messages and the input box on the right.
// All the logic lives in the useChat hook; this component only connects it to the UI.
export default function ChatPage() {
  const { messages, conversations, conversationId, loading, send, stop, retry, newChat, selectConversation, removeConversation } =
    useChat();
  return (
    <div className="flex h-full gap-4">
      {/* Conversation history: hidden on small screens to give the chat full width. */}
      <ConversationList
        conversations={conversations}
        activeId={conversationId}
        onSelect={selectConversation}
        onNew={newChat}
        onDelete={removeConversation}
      />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <ChatWindow messages={messages} loading={loading} onSuggest={send} onRetry={retry} />
        <InputBox onSend={send} onStop={stop} loading={loading} />
      </div>
    </div>
  );
}
