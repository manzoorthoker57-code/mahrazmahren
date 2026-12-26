"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { apiClient } from "@frontend/lib/api-client";
import { BRAND_NAME } from "@frontend/lib/brand";
import {
  MessageSquare,
  Send,
  Shield,
  Flag,
  Ban,
  Clock,
  CheckCheck,
  Check,
  User,
  Heart,
} from "lucide-react";

interface ChatClientProps {
  currentUserId: string;
  initialConversations: any[];
  defaultConversationId?: string;
}

export function ChatClient({
  currentUserId,
  initialConversations,
  defaultConversationId,
}: ChatClientProps) {
  const [conversations, setConversations] = useState(initialConversations);
  const [activeId, setActiveId] = useState<string | null>(
    defaultConversationId || (initialConversations[0]?.id ?? null)
  );
  const [activeChat, setActiveChat] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [messageText, setMessageText] = useState("");
  const [sending, setSending] = useState(false);
  const sendLockRef = useRef(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let ignore = false;
    async function fetchMessages() {
      if (!activeId) return;
      const res = await apiClient.get<{ conversation: any }>(`/api/conversations/${activeId}`);
      if (res.ok && res.data && !ignore) {
        setActiveChat(res.data.conversation);
        setMessages(res.data.conversation.messages || []);
      }
    }
    fetchMessages();
    return () => {
      ignore = true;
    };
  }, [activeId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sendLockRef.current || !activeId || !messageText.trim()) return;

    sendLockRef.current = true;
    setSending(true);
    const content = messageText.trim();
    setMessageText("");

    try {
      const res = await apiClient.post<{ message: any }>(
        `/api/conversations/${activeId}/messages`,
        { content },
        { toastSuccess: false }
      );

      if (res.ok && res.data) {
        setMessages((prev) => [...prev, res.data!.message]);
      } else {
        setMessageText(content);
      }
    } finally {
      setSending(false);
      sendLockRef.current = false;
    }
  };

  const getOtherParticipant = (convo: any) => {
    return convo.participants?.find((p: any) => p.userId !== currentUserId)?.user;
  };

  const otherUser = activeChat ? getOtherParticipant(activeChat) : null;
  const otherProfile = otherUser?.profile;
  const otherPhoto =
    otherProfile?.photos?.[0]?.url ||
    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400";

  return (
    <div className="bg-white rounded-3xl border border-stone-200 shadow-md overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[580px]">
      {/* Conversations Sidebar */}
      <div className="md:col-span-4 border-r border-stone-200 flex flex-col bg-[#FAF8F5]">
        <div className="p-4 border-b border-stone-200">
          <h3 className="font-serif font-bold text-base text-emerald-950">
            Active Connections ({conversations.length})
          </h3>
        </div>

        <div className="divide-y divide-stone-200 overflow-y-auto flex-1">
          {conversations.length === 0 ? (
            <div className="p-8 text-center text-stone-500 text-xs space-y-2">
              <MessageSquare className="w-8 h-8 text-stone-300 mx-auto" />
              <p>No active conversations yet.</p>
              <p className="text-[11px] text-stone-400">
                Direct messaging unlocks once an interest is mutually accepted.
              </p>
            </div>
          ) : (
            conversations.map((convo) => {
              const partner = getOtherParticipant(convo);
              const partnerProfile = partner?.profile;
              const photo =
                partnerProfile?.photos?.[0]?.url ||
                "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400";
              const lastMsg = convo.messages?.[0];
              const isSelected = convo.id === activeId;

              return (
                <button
                  key={convo.id}
                  onClick={() => setActiveId(convo.id)}
                  className={`w-full p-4 text-left flex items-start gap-3.5 transition-colors ${
                    isSelected ? "bg-emerald-50/80 border-r-4 border-emerald-900" : "hover:bg-stone-100"
                  }`}
                >
                  <img
                    src={photo}
                    alt={partner?.fullName}
                    className="w-12 h-12 rounded-2xl object-cover border border-amber-300 flex-shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="font-serif font-bold text-sm text-emerald-950 truncate">
                        {partner?.fullName}
                      </p>
                    </div>
                    <p className="text-[11px] text-stone-500 truncate">
                      {partnerProfile?.district}, Kashmir • {partnerProfile?.profession}
                    </p>
                    {lastMsg && (
                      <p className="text-xs text-stone-600 truncate mt-1">
                        {lastMsg.content}
                      </p>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className="md:col-span-8 flex flex-col justify-between h-[600px] bg-white">
        {activeChat && otherUser ? (
          <>
            {/* Chat Header */}
            <div className="p-4 border-b border-stone-200 flex items-center justify-between bg-white">
              <div className="flex items-center gap-3">
                <img
                  src={otherPhoto}
                  alt={otherUser.fullName}
                  className="w-10 h-10 rounded-2xl object-cover border border-amber-300"
                />
                <div>
                  <h4 className="font-serif font-bold text-base text-emerald-950">
                    {otherUser.fullName}
                  </h4>
                  <p className="text-[11px] text-emerald-800 font-medium">
                    {otherProfile?.district}, Kashmir • Connected
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {otherProfile?.id && (
                  <Link
                    href={`/profiles/${otherProfile.id}`}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-stone-700"
                  >
                    View Full Profile
                  </Link>
                )}
              </div>
            </div>

            {/* Messages Scroll Area */}
            <div className="p-6 overflow-y-auto flex-1 space-y-4 bg-[#FAF8F5]/60">
              <div className="p-3 bg-amber-50 border border-amber-200/80 rounded-2xl text-center text-xs text-amber-950 max-w-lg mx-auto">
                <p className="font-bold">Honorable Communication Reminder</p>
                <p className="text-[11px] text-stone-600 mt-0.5">
                  All messages on {BRAND_NAME} should uphold traditional Kashmiri family courtesy and respect.
                </p>
              </div>

              {messages.map((m) => {
                const isMine = m.senderId === currentUserId;
                const time = new Date(m.createdAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                });

                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}
                  >
                    <div
                      className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-xs sm:text-sm leading-relaxed shadow-xs ${
                        isMine
                          ? "bg-[#0F382A] text-white rounded-br-xs"
                          : "bg-white text-stone-900 border border-stone-200 rounded-bl-xs"
                      }`}
                    >
                      <p>{m.content}</p>
                    </div>
                    <div className="flex items-center gap-1 text-[10px] text-stone-400 mt-1 px-1">
                      <span>{time}</span>
                      {isMine && (
                        <span>
                          {m.isRead ? (
                            <CheckCheck className="w-3 h-3 text-amber-600 inline" />
                          ) : (
                            <Check className="w-3 h-3 text-stone-400 inline" />
                          )}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input Box */}
            <form onSubmit={handleSendMessage} className="p-4 border-t border-stone-200 flex gap-2 bg-white">
              <input
                type="text"
                required
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder="Write a respectful message..."
                className="flex-1 p-3 bg-stone-50 border border-stone-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
              />
              <button
                type="submit"
                disabled={sending || !messageText.trim()}
                className="px-5 py-3 rounded-xl font-bold text-white bg-[#0F382A] hover:bg-[#164E3A] disabled:opacity-50 transition-colors shadow-md flex items-center gap-1.5"
              >
                <Send className="w-4 h-4 text-amber-300" />
                <span className="hidden sm:inline">Send</span>
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-stone-400 space-y-3">
            <MessageSquare className="w-12 h-12 text-stone-300" />
            <h4 className="font-serif font-bold text-lg text-emerald-950">
              Select a Connected Conversation
            </h4>
            <p className="text-xs max-w-xs">
              Choose a connection from the left list to review message history and communicate.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
