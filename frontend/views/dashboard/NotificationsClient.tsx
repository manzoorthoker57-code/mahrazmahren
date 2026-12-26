"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiClient } from "@frontend/lib/api-client";
import {
  Bell,
  Heart,
  Sparkles,
  MessageSquare,
  ShieldCheck,
  CheckCircle,
  ExternalLink,
} from "lucide-react";

interface NotificationsClientProps {
  initialNotifications: any[];
}

export function NotificationsClient({ initialNotifications }: NotificationsClientProps) {
  const router = useRouter();
  const [notifications, setNotifications] = useState(initialNotifications);
  const [markingAll, setMarkingAll] = useState(false);

  const markAllRead = async () => {
    if (markingAll) return;
    setMarkingAll(true);
    try {
      const res = await apiClient.put("/api/notifications", { markAll: true });
      if (res.ok) {
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
        router.refresh();
      }
    } finally {
      setMarkingAll(false);
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "INTEREST_RECEIVED":
      case "INTEREST_ACCEPTED":
        return <Heart className="w-5 h-5 text-amber-600" />;
      case "MUTUAL_MATCH":
        return <Sparkles className="w-5 h-5 text-amber-500" />;
      case "MESSAGE":
        return <MessageSquare className="w-5 h-5 text-emerald-800" />;
      default:
        return <ShieldCheck className="w-5 h-5 text-emerald-700" />;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-stone-500">
          Showing {notifications.length} recent alerts
        </p>
        <button
          type="button"
          disabled={markingAll}
          onClick={markAllRead}
          className="text-xs font-bold text-emerald-900 hover:text-amber-700 underline disabled:opacity-50 cursor-pointer"
        >
          {markingAll ? "Marking read..." : "Mark all as read"}
        </button>
      </div>

      {notifications.length === 0 ? (
        <div className="bg-white p-12 rounded-3xl border border-stone-200 text-center space-y-3">
          <Bell className="w-10 h-10 text-stone-300 mx-auto" />
          <h3 className="font-serif font-bold text-emerald-950 text-lg">No Notifications</h3>
          <p className="text-xs text-stone-500">
            You are all caught up with your matrimonial alerts.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`p-5 rounded-2xl border transition-all flex items-start gap-4 ${
                n.isRead
                  ? "bg-white border-stone-200"
                  : "bg-emerald-50/70 border-emerald-300/80 shadow-xs"
              }`}
            >
              <div className="p-2.5 rounded-xl bg-white border border-stone-200 shadow-xs flex-shrink-0">
                {getIcon(n.type)}
              </div>

              <div className="flex-1 space-y-1">
                <div className="flex items-center justify-between">
                  <h4 className="font-serif font-bold text-sm text-emerald-950">
                    {n.title}
                  </h4>
                  <span className="text-[10px] text-stone-400">
                    {new Date(n.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-xs text-stone-600 leading-relaxed">{n.message}</p>
                {n.link && (
                  <Link
                    href={n.link}
                    className="inline-flex items-center gap-1 text-xs font-bold text-emerald-900 hover:text-amber-700 pt-1"
                  >
                    <span>View Details</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
