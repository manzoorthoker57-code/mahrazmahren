"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiClient } from "@frontend/lib/api-client";
import {
  Heart,
  CheckCircle,
  XCircle,
  Clock,
  ArrowRight,
  MessageSquare,
  ShieldCheck,
  Undo2,
} from "lucide-react";

interface InterestsTabsProps {
  receivedInterests: any[];
  sentInterests: any[];
}

export function InterestsTabs({
  receivedInterests: initialReceived,
  sentInterests: initialSent,
}: InterestsTabsProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"received" | "sent">("received");
  const [received, setReceived] = useState(initialReceived);
  const [sent, setSent] = useState(initialSent);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const calculateAge = (dob: string) => {
    const birth = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    return age;
  };

  const handleAction = async (id: string, action: "ACCEPT" | "DECLINE" | "WITHDRAW") => {
    setActionLoading(id);
    try {
      const res = await apiClient.put(`/api/interests/${id}`, { action });

      if (res.ok) {
        if (action === "ACCEPT" || action === "DECLINE") {
          setReceived((prev) =>
            prev.map((item) =>
              item.id === id
                ? { ...item, status: action === "ACCEPT" ? "ACCEPTED" : "DECLINED" }
                : item
            )
          );
        } else if (action === "WITHDRAW") {
          setSent((prev) =>
            prev.map((item) =>
              item.id === id ? { ...item, status: "WITHDRAWN" } : item
            )
          );
        }
        router.refresh();
      }
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Tabs Selector */}
      <div className="flex border-b border-stone-200">
        <button
          onClick={() => setActiveTab("received")}
          className={`py-3 px-6 font-bold text-sm border-b-2 transition-all ${
            activeTab === "received"
              ? "border-[#0F382A] text-emerald-950 font-serif text-base"
              : "border-transparent text-stone-500 hover:text-stone-900"
          }`}
        >
          Received Interests ({received.length})
        </button>
        <button
          onClick={() => setActiveTab("sent")}
          className={`py-3 px-6 font-bold text-sm border-b-2 transition-all ${
            activeTab === "sent"
              ? "border-[#0F382A] text-emerald-950 font-serif text-base"
              : "border-transparent text-stone-500 hover:text-stone-900"
          }`}
        >
          Sent Interests ({sent.length})
        </button>
      </div>

      {/* RECEIVED TAB */}
      {activeTab === "received" && (
        <div className="space-y-4">
          {received.length === 0 ? (
            <div className="bg-white p-12 rounded-3xl border border-stone-200 text-center space-y-3">
              <Heart className="w-10 h-10 text-stone-300 mx-auto" />
              <h3 className="font-serif font-bold text-emerald-950 text-lg">No Received Interests Yet</h3>
              <p className="text-stone-500 text-xs">
                As compatible matches discover your profile, new connection requests will appear here.
              </p>
            </div>
          ) : (
            received.map((item) => {
              const sender = item.sender;
              const profile = sender.profile;
              const age = calculateAge(sender.dateOfBirth);
              const photo =
                profile?.photos[0]?.url ||
                "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400";

              return (
                <div
                  key={item.id}
                  className="bg-white p-6 rounded-3xl border border-stone-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6"
                >
                  <div className="flex items-start gap-4">
                    <img
                      src={photo}
                      alt={sender.fullName}
                      className="w-16 h-16 rounded-2xl object-cover border border-amber-300 flex-shrink-0"
                    />
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/profiles/${profile?.id}`}
                          className="font-serif font-bold text-lg text-emerald-950 hover:text-amber-800"
                        >
                          {sender.fullName}
                        </Link>
                        {profile?.isVerified && (
                          <span className="p-1 bg-emerald-50 text-emerald-800 rounded-full" title="Verified">
                            <ShieldCheck className="w-4 h-4" />
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-stone-600">
                        {age} yrs • {profile?.district}, Kashmir • {profile?.profession}
                      </p>
                      {item.message && (
                        <p className="text-xs text-stone-700 italic bg-[#FAF8F5] p-2.5 rounded-xl border border-stone-200 mt-2">
                          &ldquo;{item.message}&rdquo;
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Actions & Status */}
                  <div className="flex items-center gap-3 self-end md:self-center">
                    {item.status === "PENDING" ? (
                      <>
                        <button
                          type="button"
                          disabled={actionLoading === item.id}
                          onClick={() => handleAction(item.id, "DECLINE")}
                          className="px-4 py-2 text-xs font-bold text-stone-600 bg-stone-100 hover:bg-stone-200 rounded-xl transition-colors"
                        >
                          Decline Respectfully
                        </button>
                        <button
                          type="button"
                          disabled={actionLoading === item.id}
                          onClick={() => handleAction(item.id, "ACCEPT")}
                          className="px-5 py-2 text-xs font-bold text-white bg-[#0F382A] hover:bg-[#164E3A] rounded-xl transition-colors shadow-md flex items-center gap-1.5"
                        >
                          <CheckCircle className="w-3.5 h-3.5 text-amber-300" />
                          Accept Interest
                        </button>
                      </>
                    ) : item.status === "ACCEPTED" ? (
                      <div className="flex items-center gap-3">
                        <span className="px-3 py-1 bg-emerald-100 text-emerald-900 rounded-full text-xs font-bold flex items-center gap-1">
                          <CheckCircle className="w-3.5 h-3.5" /> Accepted & Connected
                        </span>
                        <Link
                          href="/dashboard/messages"
                          className="px-4 py-2 text-xs font-bold text-white bg-[#0F382A] rounded-xl flex items-center gap-1.5"
                        >
                          <MessageSquare className="w-3.5 h-3.5 text-amber-300" />
                          Message
                        </Link>
                      </div>
                    ) : (
                      <span className="px-3 py-1 bg-stone-100 text-stone-600 rounded-full text-xs font-medium">
                        Declined
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* SENT TAB */}
      {activeTab === "sent" && (
        <div className="space-y-4">
          {sent.length === 0 ? (
            <div className="bg-white p-12 rounded-3xl border border-stone-200 text-center space-y-3">
              <Clock className="w-10 h-10 text-stone-300 mx-auto" />
              <h3 className="font-serif font-bold text-emerald-950 text-lg">No Sent Interests Yet</h3>
              <p className="text-stone-500 text-xs">
                Explore discovery profiles and express interest to start a connection.
              </p>
              <Link
                href="/discover"
                className="inline-block mt-2 py-2 px-5 bg-[#0F382A] text-white rounded-xl text-xs font-bold"
              >
                Find Your Matches
              </Link>
            </div>
          ) : (
            sent.map((item) => {
              const receiver = item.receiver;
              const profile = receiver.profile;
              const age = calculateAge(receiver.dateOfBirth);
              const photo =
                profile?.photos[0]?.url ||
                "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400";

              return (
                <div
                  key={item.id}
                  className="bg-white p-6 rounded-3xl border border-stone-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6"
                >
                  <div className="flex items-start gap-4">
                    <img
                      src={photo}
                      alt={receiver.fullName}
                      className="w-16 h-16 rounded-2xl object-cover border border-amber-300 flex-shrink-0"
                    />
                    <div className="space-y-1">
                      <Link
                        href={`/profiles/${profile?.id}`}
                        className="font-serif font-bold text-lg text-emerald-950 hover:text-amber-800"
                      >
                        {receiver.fullName}
                      </Link>
                      <p className="text-xs text-stone-600">
                        {age} yrs • {profile?.district}, Kashmir • {profile?.profession}
                      </p>
                      {item.message && (
                        <p className="text-xs text-stone-600 italic mt-1 line-clamp-1">
                          &ldquo;{item.message}&rdquo;
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end md:self-center">
                    {item.status === "PENDING" ? (
                      <div className="flex items-center gap-2">
                        <span className="px-3 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-full text-xs font-bold flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" /> Pending Response
                        </span>
                        <button
                          type="button"
                          disabled={actionLoading === item.id}
                          onClick={() => handleAction(item.id, "WITHDRAW")}
                          className="px-3 py-1 text-xs font-semibold text-stone-500 hover:text-red-700"
                          title="Withdraw sent interest"
                        >
                          Withdraw
                        </button>
                      </div>
                    ) : item.status === "ACCEPTED" ? (
                      <div className="flex items-center gap-2">
                        <span className="px-3 py-1 bg-emerald-100 text-emerald-900 rounded-full text-xs font-bold flex items-center gap-1">
                          <CheckCircle className="w-3.5 h-3.5" /> Accepted!
                        </span>
                        <Link
                          href="/dashboard/messages"
                          className="px-4 py-2 text-xs font-bold text-white bg-[#0F382A] rounded-xl flex items-center gap-1.5"
                        >
                          <MessageSquare className="w-3.5 h-3.5 text-amber-300" />
                          Chat
                        </Link>
                      </div>
                    ) : item.status === "WITHDRAWN" ? (
                      <span className="px-3 py-1 bg-stone-100 text-stone-500 rounded-full text-xs">
                        Withdrawn
                      </span>
                    ) : (
                      <span className="px-3 py-1 bg-stone-100 text-stone-500 rounded-full text-xs">
                        Declined
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
