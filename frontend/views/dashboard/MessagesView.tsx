import { ChatClient } from "./ChatClient";

export function MessagesView({
  currentUserId,
  conversations,
  defaultConversationId,
}: {
  currentUserId: string;
  conversations: any[];
  defaultConversationId?: string;
}) {
  return (
    <div className="py-8 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      <div>
        <span className="text-xs font-bold uppercase tracking-widest text-amber-800 bg-amber-100 px-3 py-1 rounded-full">
          Dignified Communication
        </span>
        <h1 className="font-serif text-3xl font-bold text-emerald-950 mt-1">
          Messages & Conversations
        </h1>
      </div>

      <ChatClient
        currentUserId={currentUserId}
        initialConversations={conversations}
        defaultConversationId={defaultConversationId}
      />
    </div>
  );
}
