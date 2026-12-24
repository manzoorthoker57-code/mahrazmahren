"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiClient } from "@frontend/lib/api-client";
import {
  ShieldCheck,
  Heart,
  Bookmark,
  MapPin,
  GraduationCap,
  Briefcase,
  Sparkles,
  Send,
  Flag,
  Lock,
  Info,
  CheckCircle,
} from "lucide-react";

interface ProfileCardProps {
  profile: any;
  currentUserId?: string | null;
  compatibility?: {
    totalScore: number;
    explanation: string;
    factors: any;
  };
  initialShortlisted?: boolean;
}

export function ProfileCard({
  profile,
  currentUserId,
  compatibility,
  initialShortlisted = false,
}: ProfileCardProps) {
  const router = useRouter();
  const [shortlisted, setShortlisted] = useState(initialShortlisted);
  const [interestSent, setInterestSent] = useState(false);
  const [showInterestModal, setShowInterestModal] = useState(false);
  const [interestMessage, setInterestMessage] = useState(
    "Assalamu Alaikum. Our family reviewed your profile and we would be honored to connect respectfully."
  );
  const [sendingInterest, setSendingInterest] = useState(false);
  const [showScoreModal, setShowScoreModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState("Inappropriate content");
  const [reportSuccess, setReportSuccess] = useState(false);

  const calculateAge = (dob: string) => {
    const birth = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    return age;
  };

  const age = calculateAge(profile.user.dateOfBirth);
  const isSelf = currentUserId === profile.userId;

  const photoUrl =
    profile.photos?.[0]?.url ||
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400";

  const handleToggleShortlist = async () => {
    if (!currentUserId) {
      router.push("/login");
      return;
    }
    const res = await apiClient.post<{ shortlisted: boolean }>("/api/shortlist", {
      profileId: profile.id,
    });
    if (res.ok && res.data) {
      setShortlisted(res.data.shortlisted);
    }
  };

  const handleSendInterest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUserId) {
      router.push("/login");
      return;
    }
    setSendingInterest(true);
    try {
      const res = await apiClient.post("/api/interests", {
        receiverId: profile.userId,
        message: interestMessage,
      });
      if (res.ok) {
        setInterestSent(true);
        setShowInterestModal(false);
      }
    } finally {
      setSendingInterest(false);
    }
  };

  const handleSendReport = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiClient.post("/api/report", {
      reportedUserId: profile.userId,
      reportedProfileId: profile.id,
      reason: reportReason,
    });
    if (res.ok) {
      setReportSuccess(true);
      setTimeout(() => {
        setShowReportModal(false);
        setReportSuccess(false);
      }, 2000);
    }
  };

  return (
    <div className="bg-white rounded-3xl overflow-hidden border border-stone-200/90 kv-card-royal flex flex-col justify-between group">
      <div>
        {/* Card Header & Photo */}
        <div className="relative h-64 overflow-hidden bg-stone-100">
          <img
            src={photoUrl}
            alt={profile.user.fullName}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />

          {/* Badges Overlay */}
          <div className="absolute top-3 inset-x-3 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              {profile.isVerified && (
                <span className="bg-emerald-950/90 text-amber-300 text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1 backdrop-blur-xs border border-amber-400/30">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Verified
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {!isSelf && (
                <button
                  type="button"
                  onClick={handleToggleShortlist}
                  className={`p-2 rounded-full backdrop-blur-md transition-colors ${
                    shortlisted
                      ? "bg-amber-400 text-emerald-950 shadow-md"
                      : "bg-black/40 text-white hover:bg-black/60"
                  }`}
                  title={shortlisted ? "Saved in Shortlist" : "Add to Shortlist"}
                >
                  <Bookmark className={`w-4 h-4 ${shortlisted ? "fill-current" : ""}`} />
                </button>
              )}
            </div>
          </div>

          {/* Bottom Gradient with Name & Age */}
          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-4 text-white">
            <div className="flex items-end justify-between">
              <div>
                <p className="font-serif font-bold text-lg leading-tight">
                  {profile.user.fullName}
                </p>
                <p className="text-xs text-amber-200 font-medium">
                  {age} yrs • {profile.district}, Kashmir
                </p>
              </div>

              {compatibility && (
                <button
                  type="button"
                  onClick={() => setShowScoreModal(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-900/90 border border-amber-400/40 text-amber-300 text-xs font-bold shadow-xs hover:bg-emerald-800 transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  {compatibility.totalScore}%
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Card Body */}
        <div className="p-5 space-y-3.5">
          <p className="text-xs text-stone-700 italic line-clamp-2">
            &ldquo;{profile.headline || profile.bio}&rdquo;
          </p>

          <div className="space-y-2 text-xs text-stone-600 border-t border-stone-100 pt-3">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-3.5 h-3.5 text-emerald-800 flex-shrink-0" />
              <span className="truncate">{profile.highestEducation}</span>
            </div>
            <div className="flex items-center gap-2">
              <Briefcase className="w-3.5 h-3.5 text-emerald-800 flex-shrink-0" />
              <span className="truncate">{profile.profession}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-emerald-800 flex-shrink-0" />
              <span className="truncate">{profile.city || profile.district} • {profile.community}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Card Actions */}
      <div className="p-5 pt-0 space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <Link
            href={`/profiles/${profile.id}`}
            className="w-full py-2.5 text-center text-xs font-bold text-stone-800 bg-stone-100 hover:bg-stone-200 rounded-xl transition-colors"
          >
            View Details
          </Link>

          {!isSelf ? (
            interestSent ? (
              <span className="w-full py-2.5 text-center text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-center gap-1">
                <CheckCircle className="w-3.5 h-3.5" /> Sent
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setShowInterestModal(true)}
                className="w-full py-2.5 text-center text-xs font-bold text-white bg-[#0F382A] hover:bg-[#164E3A] rounded-xl transition-all shadow-xs flex items-center justify-center gap-1.5"
              >
                <Heart className="w-3.5 h-3.5 text-amber-300" />
                Interest
              </button>
            )
          ) : (
            <Link
              href="/dashboard/profile/wizard"
              className="w-full py-2.5 text-center text-xs font-bold text-amber-900 bg-amber-50 rounded-xl"
            >
              My Profile
            </Link>
          )}
        </div>

        {!isSelf && (
          <div className="text-right">
            <button
              type="button"
              onClick={() => setShowReportModal(true)}
              className="text-[10px] text-stone-400 hover:text-red-700 flex items-center gap-1 ml-auto"
            >
              <Flag className="w-3 h-3" /> Report Profile
            </button>
          </div>
        )}
      </div>

      {/* EXPRESS INTEREST MODAL */}
      {showInterestModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-stone-200 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <h3 className="font-serif font-bold text-lg text-emerald-950 flex items-center gap-2">
                <Heart className="w-5 h-5 text-amber-600 fill-amber-500" />
                Express Interest to {profile.user.fullName}
              </h3>
              <button
                onClick={() => setShowInterestModal(false)}
                className="text-stone-400 hover:text-stone-700 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-stone-600 leading-relaxed">
              Expressing interest communicates your desire for a respectful matrimonial alliance. You can personalize your greeting below:
            </p>

            <form onSubmit={handleSendInterest} className="space-y-4">
              <textarea
                rows={4}
                required
                value={interestMessage}
                onChange={(e) => setInterestMessage(e.target.value)}
                className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-xs focus:ring-2 focus:ring-emerald-800 outline-hidden"
              />

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowInterestModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-stone-600 bg-stone-100 hover:bg-stone-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sendingInterest}
                  className="px-6 py-2 rounded-xl text-xs font-bold text-white bg-[#0F382A] hover:bg-[#164E3A] flex items-center gap-1.5 shadow-md"
                >
                  <Send className="w-3.5 h-3.5 text-amber-300" />
                  {sendingInterest ? "Sending..." : "Send Respectful Interest"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* COMPATIBILITY SCORE BREAKDOWN MODAL */}
      {showScoreModal && compatibility && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-stone-200 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-500" />
                <h3 className="font-serif font-bold text-lg text-emerald-950">
                  Compatibility Breakdown ({compatibility.totalScore}%)
                </h3>
              </div>
              <button
                onClick={() => setShowScoreModal(false)}
                className="text-stone-400 hover:text-stone-700 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-stone-600 leading-relaxed italic">
              {compatibility.explanation}
            </p>

            <div className="space-y-3 pt-2 text-xs">
              {Object.entries(compatibility.factors).map(([key, item]: [string, any]) => (
                <div key={key} className="space-y-1">
                  <div className="flex justify-between font-semibold text-stone-700">
                    <span>{item.label}</span>
                    <span>{item.score} / {item.max} pts</span>
                  </div>
                  <div className="w-full bg-stone-100 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        item.passed ? "bg-emerald-700" : "bg-amber-500"
                      }`}
                      style={{ width: `${(item.score / item.max) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-stone-200 text-center">
              <button
                onClick={() => setShowScoreModal(false)}
                className="px-6 py-2 rounded-xl text-xs font-bold text-emerald-950 bg-stone-100 hover:bg-stone-200"
              >
                Close Breakdown
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REPORT MODAL */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 space-y-4 shadow-2xl border border-stone-200">
            <h3 className="font-serif font-bold text-base text-red-900 flex items-center gap-2">
              <Flag className="w-4 h-4 text-red-700" />
              Report Profile to Moderation Desk
            </h3>

            {reportSuccess ? (
              <div className="p-4 bg-emerald-50 text-emerald-800 rounded-xl text-xs text-center font-medium">
                Report submitted for administrative review. Thank you for protecting community safety.
              </div>
            ) : (
              <form onSubmit={handleSendReport} className="space-y-3">
                <label className="block text-xs font-semibold text-stone-700">
                  Select Reason:
                </label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full p-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs"
                >
                  <option value="Fictitious or misleading information">Fictitious or misleading information</option>
                  <option value="Inappropriate photograph">Inappropriate photograph</option>
                  <option value="Commercial / Non-matrimonial intent">Commercial / Non-matrimonial intent</option>
                  <option value="Harassment or abusive behavior">Harassment or abusive behavior</option>
                  <option value="Other concern">Other concern</option>
                </select>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowReportModal(false)}
                    className="px-3 py-1.5 text-xs text-stone-600 bg-stone-100 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 text-xs font-bold text-white bg-red-700 hover:bg-red-800 rounded-lg"
                  >
                    Submit Report
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
