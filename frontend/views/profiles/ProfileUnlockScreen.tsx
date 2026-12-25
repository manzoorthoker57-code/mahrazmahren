"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Coins,
  Lock,
  MapPin,
  ShieldCheck,
  Unlock,
} from "lucide-react";
import { apiClient } from "@frontend/lib/api-client";
import {
  PackagePaymentCheckout,
  type PackagePurchasePaymentSummary,
} from "@frontend/components/payments/PackagePaymentCheckout";

export interface ProfileUnlockScreenProps {
  basicProfile: {
    id: string;
    userId: string;
    fullName: string;
    district: string;
  };
  isAuthenticated: boolean;
  availableCredits: number;
  totalCreditsPurchased: number;
  latestPayment: PackagePurchasePaymentSummary | null;
}

export function ProfileUnlockScreen({
  basicProfile,
  isAuthenticated,
  availableCredits,
  totalCreditsPurchased,
  latestPayment,
}: ProfileUnlockScreenProps) {
  const router = useRouter();
  const [unlocking, setUnlocking] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);

  const handleUnlockWithCredit = async () => {
    setUnlockError(null);
    setUnlocking(true);
    try {
      const res = await apiClient.post<{
        success: boolean;
        creditsRemaining: number;
      }>(`/api/profiles/${basicProfile.id}/unlock`, {});
      if (res.ok) {
        router.refresh();
      } else {
        setUnlockError(res.error || "Unable to unlock this profile right now.");
      }
    } catch {
      setUnlockError("Network error while unlocking profile. Please try again.");
    } finally {
      setUnlocking(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFBF7] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-8">
        <Link
          href="/discover"
          className="inline-flex items-center gap-2 text-sm text-emerald-800 hover:text-amber-700 font-semibold transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Find Your Matches
        </Link>

        {/* Locked Profile Summary Header (Name + District Only) */}
        <div className="bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-emerald-800 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-6 opacity-10 pointer-events-none">
            <Lock className="w-32 h-32 text-amber-300" />
          </div>

          <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/30 text-xs font-bold uppercase tracking-wider mb-3">
                <Lock className="w-3.5 h-3.5" />
                Private Profile &middot; 1 Credit to Unlock
              </span>
              <h1 className="text-3xl sm:text-4xl font-serif font-bold text-white">
                {basicProfile.fullName}
              </h1>
              <p className="mt-2 inline-flex items-center gap-1.5 text-emerald-100 text-sm font-medium">
                <MapPin className="w-4 h-4 text-amber-400" />
                District: <span className="font-semibold text-white">{basicProfile.district}</span>
              </p>
              <p className="mt-3 text-xs sm:text-sm text-emerald-100/90 max-w-2xl leading-relaxed">
                Photographs, age, education, profession, family details, personal description, and
                verified contact numbers remain protected until unlocked using 1 profile access credit.
              </p>
            </div>

            {isAuthenticated && (
              <div className="flex-shrink-0 bg-white/10 backdrop-blur-sm border border-amber-400/40 rounded-2xl px-6 py-4 text-center">
                <p className="text-[11px] uppercase tracking-wider text-amber-200 font-semibold">
                  Your Balance
                </p>
                <p className="text-2xl font-serif font-bold text-amber-300 mt-1 flex items-center justify-center gap-1.5">
                  <Coins className="w-5 h-5" />
                  {availableCredits} Credit{availableCredits === 1 ? "" : "s"}
                </p>
                {totalCreditsPurchased > 0 && (
                  <p className="text-[11px] text-emerald-100/80 mt-0.5">
                    {`Available Credits: ${availableCredits} / ${totalCreditsPurchased}`}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* If credits are available, let user unlock in 1 click without making another payment */}
        {isAuthenticated && availableCredits >= 1 && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-emerald-700 shadow-lg space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Credits Ready
                </span>
                <h2 className="font-serif text-2xl font-bold text-emerald-950">
                  Unlock {basicProfile.fullName}&apos;s Complete Profile
                </h2>
                <p className="text-sm text-stone-600">
                  Uses exactly <strong>1 credit</strong> ({availableCredits} available). Once unlocked,
                  this profile stays permanently accessible with zero repeat deductions.
                </p>
              </div>

              <button
                type="button"
                disabled={unlocking}
                onClick={handleUnlockWithCredit}
                className="px-6 py-3.5 rounded-xl bg-emerald-900 hover:bg-emerald-950 disabled:opacity-60 text-white font-bold text-sm shadow-md transition-all cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Unlock className="w-4 h-4 text-amber-300" />
                {unlocking
                  ? "Unlocking Profile..."
                  : "Unlock Full Profile (Uses 1 Credit)"}
              </button>
            </div>

            {unlockError && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-800 font-medium">
                {unlockError}
              </div>
            )}

            <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-xs text-stone-500">
              <span>Want additional credits for future matches?</span>
              <Link
                href="/dashboard/credits"
                className="font-bold text-emerald-900 hover:text-amber-700 underline"
              >
                Purchase More Credits
              </Link>
            </div>
          </div>
        )}

        {/* When credits are zero or visitor is signed out, show Packages + PhonePe QR / Bank Transfer */}
        {(!isAuthenticated || availableCredits === 0) && (
          <PackagePaymentCheckout
            isAuthenticated={isAuthenticated}
            targetProfileId={basicProfile.id}
            latestPayment={latestPayment}
            redirectAfterLoginPath={`/profiles/${basicProfile.id}`}
          />
        )}
      </div>
    </div>
  );
}
