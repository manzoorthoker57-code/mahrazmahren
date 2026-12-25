"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiClient } from "@frontend/lib/api-client";
import type { UnlockPaymentStatusValue } from "@frontend/lib/payment-config";
import {
  Bookmark,
  CheckCircle2,
  Clock,
  Lock,
  MapPin,
  ShieldCheck,
  Unlock,
  XCircle,
} from "lucide-react";

interface ProfileCardProps {
  profile: {
    id: string;
    userId: string;
    district: string;
    user: {
      id: string;
      fullName: string;
    };
  };
  currentUserId?: string | null;
  unlockStatus?: UnlockPaymentStatusValue;
  initialShortlisted?: boolean;
}

export function ProfileCard({
  profile,
  currentUserId,
  unlockStatus = "NONE",
  initialShortlisted = false,
}: ProfileCardProps) {
  const router = useRouter();
  const [shortlisted, setShortlisted] = useState(initialShortlisted);
  const isSelf = currentUserId === profile.userId;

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

  return (
    <div className="bg-white rounded-3xl overflow-hidden border border-stone-200/90 kv-card-royal flex flex-col justify-between group">
      <div>
        {/* Privacy-First Header */}
        <div className="relative bg-gradient-to-br from-[#0A2A1E] via-[#0F382A] to-[#144634] p-5 text-white border-b border-amber-400/25">
          <div className="flex items-center justify-between gap-2">
            <span className="bg-emerald-950/90 text-amber-300 text-xs font-bold px-2.5 py-1 rounded-full inline-flex items-center gap-1 border border-amber-400/30">
              <ShieldCheck className="w-3.5 h-3.5" />
              Verified
            </span>

            {!isSelf && (
              <button
                type="button"
                onClick={handleToggleShortlist}
                className={`p-2 rounded-full transition-colors cursor-pointer ${
                  shortlisted
                    ? "bg-amber-400 text-emerald-950 shadow-md"
                    : "bg-white/10 text-white hover:bg-white/20"
                }`}
                title={shortlisted ? "Saved in Shortlist" : "Add to Shortlist"}
                aria-label={shortlisted ? "Saved in Shortlist" : "Add to Shortlist"}
              >
                <Bookmark className={`w-4 h-4 ${shortlisted ? "fill-current" : ""}`} />
              </button>
            )}
          </div>

          <div className="mt-5">
            <p className="text-[11px] uppercase tracking-widest text-amber-300/90 font-semibold">
              Profile Name
            </p>
            <h3 className="font-serif font-bold text-xl leading-snug text-white mt-0.5">
              {profile.user.fullName}
            </h3>
          </div>
        </div>

        {/* Basic Profile Info Only (Name + District) */}
        <div className="p-5 space-y-4">
          <div className="flex items-center gap-2.5 text-sm text-emerald-950 bg-[#FDFBF7] px-3.5 py-2.5 rounded-2xl border border-stone-200/80">
            <MapPin className="w-4 h-4 text-amber-700 flex-shrink-0" />
            <div>
              <span className="text-[11px] uppercase tracking-wider text-stone-500 block leading-none">
                District
              </span>
              <span className="font-semibold text-sm">{profile.district}</span>
            </div>
          </div>

          <div className="pt-1">
            {unlockStatus === "APPROVED" ? (
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>Full Profile Unlocked</span>
              </div>
            ) : unlockStatus === "PENDING_VERIFICATION" ? (
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                <Clock className="w-4 h-4 flex-shrink-0" />
                <span>Pending Verification</span>
              </div>
            ) : unlockStatus === "REJECTED" ? (
              <div className="flex items-center gap-2 text-xs font-semibold text-red-800 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                <XCircle className="w-4 h-4 flex-shrink-0" />
                <span>Payment Rejected — Resubmit</span>
              </div>
            ) : (
              <div className="flex items-start gap-2 text-xs text-stone-500 bg-stone-50 border border-stone-200/70 rounded-xl px-3 py-2.5 leading-relaxed">
                <Lock className="w-3.5 h-3.5 text-amber-700 flex-shrink-0 mt-0.5" />
                <span>
                  Personal photos, education, profession &amp; family details unlock after payment verification.
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Card Action */}
      <div className="p-5 pt-0">
        <Link
          href={`/profiles/${profile.id}`}
          className="w-full py-3 px-4 text-center text-xs font-bold text-white bg-[#0F382A] hover:bg-[#164E3A] rounded-xl transition-all shadow-xs flex items-center justify-center gap-2"
        >
          {unlockStatus === "APPROVED" || isSelf ? (
            <>
              <Unlock className="w-3.5 h-3.5 text-amber-300" />
              View Full Profile
            </>
          ) : (
            <>
              <Lock className="w-3.5 h-3.5 text-amber-300" />
              View Full Profile
            </>
          )}
        </Link>
      </div>
    </div>
  );
}
