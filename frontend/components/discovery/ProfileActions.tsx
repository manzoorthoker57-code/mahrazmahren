"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiClient } from "@frontend/lib/api-client";
import {
  Heart,
  Bookmark,
  ShieldBan,
  Flag,
  CheckCircle2,
  XCircle,
  MessageSquare,
  Edit3,
  Clock,
  Send,
} from "lucide-react";

interface ProfileActionsProps {
  profileId: string;
  targetUserId: string;
  targetName: string;
  isAuthenticated: boolean;
  isOwnProfile: boolean;
  isMutualMatch: boolean;
  initialShortlisted: boolean;
  initialInterest: {
    id: string;
    status: string;
    direction: "SENT" | "RECEIVED";
  } | null;
}

export function ProfileActions({
  profileId,
  targetUserId,
  targetName,
  isAuthenticated,
  isOwnProfile,
  isMutualMatch,
  initialShortlisted,
  initialInterest,
}: ProfileActionsProps) {
  const router = useRouter();
  const [shortlisted, setShortlisted] = useState(initialShortlisted);
  const [interest, setInterest] = useState(initialInterest);
  const [busy, setBusy] = useState(false);

  const [showInterestModal, setShowInterestModal] = useState(false);
  const [interestMessage, setInterestMessage] = useState(
    "Assalamu Alaikum. Our family reviewed your profile and would be honored to connect respectfully."
  );

  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState("Inappropriate content");
  const [reportDetails, setReportDetails] = useState("");

  if (isOwnProfile) {
    return (
      <div className="flex flex-wrap items-center gap-3 pt-3">
        <Link
          href="/dashboard/profile/wizard"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs text-amber-50 bg-[#0A2A1E] hover:bg-[#144634] transition-colors shadow-xs"
        >
          <Edit3 className="w-3.5 h-3.5 text-amber-300" />
          Edit Profile Wizard
        </Link>
        <Link
          href="/dashboard/settings"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs text-emerald-950 bg-[#F3ECDD] hover:bg-stone-200 transition-colors"
        >
          Privacy Settings
        </Link>
      </div>
    );
  }

  const requireAuth = () => {
    if (!isAuthenticated) {
      router.push("/login");
      return false;
    }
    return true;
  };

  const handleToggleShortlist = async () => {
    if (!requireAuth()) return;
    setBusy(true);
    try {
      const res = await apiClient.post<{ shortlisted: boolean }>("/api/shortlist", {
        profileId,
      });
      if (res.ok && res.data) {
        setShortlisted(res.data.shortlisted);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSendInterest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireAuth()) return;
    setBusy(true);
    try {
      const res = await apiClient.post<{ interest: { id: string; status: string } }>(
        "/api/interests",
        {
          receiverId: targetUserId,
          message: interestMessage,
        }
      );
      if (res.ok && res.data?.interest) {
        setInterest({
          id: res.data.interest.id,
          status: res.data.interest.status,
          direction: "SENT",
        });
        setShowInterestModal(false);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRespondInterest = async (action: "ACCEPTED" | "DECLINED") => {
    if (!interest) return;
    setBusy(true);
    try {
      const res = await apiClient.put(`/api/interests/${interest.id}`, {
        status: action,
      });
      if (res.ok) {
        setInterest({ ...interest, status: action });
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleBlock = async () => {
    if (!requireAuth()) return;
    if (
      !confirm(
        `Block ${targetName}? They will no longer be able to view your profile, send interests, or message you.`
      )
    ) {
      return;
    }

    setBusy(true);
    try {
      const res = await apiClient.post("/api/block", {
        blockedId: targetUserId,
        reason: "Blocked from profile view",
      });
      if (res.ok) {
        router.push("/discover");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireAuth()) return;
    setBusy(true);
    try {
      const res = await apiClient.post("/api/report", {
        reportedUserId: targetUserId,
        reportedProfileId: profileId,
        reason: reportReason,
        details: reportDetails.trim() || undefined,
      });
      if (res.ok) {
        setShowReportModal(false);
        setReportDetails("");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="pt-3 space-y-3">
      <div className="flex flex-wrap items-center gap-2.5">
        {isMutualMatch || interest?.status === "ACCEPTED" ? (
          <Link
            href="/dashboard/messages"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs text-emerald-950 kashmiri-gold-gradient hover:brightness-105 shadow-md transition-all"
          >
            <MessageSquare className="w-4 h-4" />
            Mutual Match — Open Messages
          </Link>
        ) : interest?.direction === "RECEIVED" && interest.status === "PENDING" ? (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleRespondInterest("ACCEPTED")}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl font-bold text-xs text-white bg-emerald-800 hover:bg-emerald-900 transition-colors shadow-xs"
            >
              <CheckCircle2 className="w-4 h-4 text-amber-300" />
              Accept Interest
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleRespondInterest("DECLINED")}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-bold text-xs text-stone-700 bg-stone-100 hover:bg-stone-200 transition-colors"
            >
              <XCircle className="w-4 h-4" />
              Decline
            </button>
          </>
        ) : interest?.direction === "SENT" && interest.status === "PENDING" ? (
          <span className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-bold text-xs text-amber-900 bg-amber-50 border border-amber-200">
            <Clock className="w-3.5 h-3.5 text-amber-700" />
            Interest Pending Review
          </span>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (requireAuth()) setShowInterestModal(true);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs text-amber-50 bg-[#0A2A1E] hover:bg-[#144634] transition-all shadow-md"
          >
            <Heart className="w-4 h-4 text-amber-300" />
            Express Interest
          </button>
        )}

        <button
          type="button"
          disabled={busy}
          onClick={handleToggleShortlist}
          className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-bold text-xs transition-all border ${
            shortlisted
              ? "bg-amber-100 text-amber-950 border-amber-300"
              : "bg-white text-stone-700 border-stone-300 hover:border-emerald-700"
          }`}
        >
          <Bookmark className={`w-3.5 h-3.5 ${shortlisted ? "fill-current text-amber-700" : ""}`} />
          {shortlisted ? "Shortlisted" : "Shortlist"}
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={handleBlock}
          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl font-bold text-xs text-stone-600 bg-stone-50 hover:bg-red-50 hover:text-red-700 border border-stone-200 transition-colors"
        >
          <ShieldBan className="w-3.5 h-3.5" />
          Block
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => {
            if (requireAuth()) setShowReportModal(true);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl font-bold text-xs text-stone-600 bg-stone-50 hover:bg-amber-50 hover:text-amber-900 border border-stone-200 transition-colors"
        >
          <Flag className="w-3.5 h-3.5" />
          Report
        </button>
      </div>

      {showInterestModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 space-y-4 kashmiri-border shadow-2xl kv-animate-scale">
            <h3 className="font-serif text-xl font-bold text-emerald-950">
              Send Matrimonial Interest
            </h3>
            <p className="text-xs text-stone-500">
              Introduce yourself respectfully to <strong>{targetName}</strong>. Direct contact remains
              private until mutual acceptance.
            </p>
            <form onSubmit={handleSendInterest} className="space-y-4">
              <textarea
                rows={4}
                required
                value={interestMessage}
                onChange={(e) => setInterestMessage(e.target.value)}
                className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-xs focus:ring-2 focus:ring-emerald-800 outline-hidden"
              />
              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setShowInterestModal(false)}
                  className="px-4 py-2 text-xs font-bold text-stone-600 bg-stone-100 rounded-xl hover:bg-stone-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2 text-xs font-bold text-amber-50 bg-[#0A2A1E] hover:bg-[#144634] rounded-xl flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5 text-amber-300" />
                  {busy ? "Sending..." : "Send Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showReportModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 space-y-4 border border-red-200 shadow-2xl kv-animate-scale">
            <h3 className="font-serif text-xl font-bold text-red-950">
              Report Profile to Safety Desk
            </h3>
            <form onSubmit={handleReportSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">Reason</label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full p-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs outline-hidden"
                >
                  <option value="Inappropriate content">Inappropriate or disrespectful content</option>
                  <option value="Fake or misleading profile">Fake or misleading identity details</option>
                  <option value="Harassment or commercial solicitation">Harassment or spam</option>
                  <option value="Privacy policy concern">Privacy concern</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Additional Details (Optional)
                </label>
                <textarea
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Provide any context to help our moderation desk review quickly..."
                  className="w-full p-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs outline-hidden"
                />
              </div>
              <div className="flex gap-2 justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setShowReportModal(false)}
                  className="px-4 py-2 text-xs font-bold text-stone-600 bg-stone-100 rounded-xl hover:bg-stone-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2 text-xs font-bold text-white bg-red-700 hover:bg-red-800 rounded-xl"
                >
                  {busy ? "Submitting..." : "Submit Report"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
