import Link from "next/link";
import { Coins, Sparkles, Users } from "lucide-react";
import type { DiscoverCardItem } from "@backend/services/discovery-data";
import { ProfileCard } from "@frontend/components/discovery/ProfileCard";
import { DiscoverFilterForm } from "@frontend/components/discover/DiscoverFilterForm";
import { PROFILE_ACCESS_PACKAGES } from "@frontend/lib/payment-config";

export type DiscoverItem = DiscoverCardItem;

export function DiscoverView({
  currentUserId,
  creditSummary = { availableCredits: 0, totalCreditsPurchased: 0 },
  items,
  params,
}: {
  currentUserId: string | null;
  creditSummary?: {
    availableCredits: number;
    totalCreditsPurchased: number;
  };
  items: DiscoverItem[];
  params: {
    gender?: string;
    minAge?: string;
    maxAge?: string;
    district?: string;
    education?: string;
    profession?: string;
  };
}) {
  const profiles = items;
  return (
    <div className="py-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 kv-animate-fade-up">
      {/* Search Header Banner */}
      <div className="kashmiri-gradient kv-khatamband-bg text-white p-8 sm:p-10 rounded-3xl border border-amber-500/35 shadow-xl space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-amber-300 bg-emerald-950/80 px-3 py-1 rounded-full border border-amber-400/30">
              Kashmiri Community Matchmaking
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-amber-50 mt-2">
              Find Your Matches
            </h1>
            <p className="text-stone-200/90 text-sm mt-1">
              Connect with admin-verified Kashmiri profiles seeking respectful matrimonial alliances.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {currentUserId && (
              <Link
                href="/dashboard/credits"
                className="px-4 py-2 rounded-xl bg-amber-400 text-emerald-950 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-amber-300 transition-colors"
              >
                <Coins className="w-3.5 h-3.5" />
                {`Available Credits: ${creditSummary.availableCredits} / ${creditSummary.totalCreditsPurchased}`}
              </Link>
            )}
            <span className="px-4 py-2 rounded-xl bg-emerald-950/80 text-amber-300 border border-amber-400/35 text-xs font-bold">
              {profiles.length} Verified Profiles
            </span>
          </div>
        </div>

        {/* Filter Bar Form */}
        <DiscoverFilterForm params={params} />
      </div>

      {/* When signed-in credits are zero, display Profile Access Packages + Purchase Credits */}
      {currentUserId && creditSummary.availableCredits === 0 && (
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-amber-300/80 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-amber-800 bg-amber-100 px-3 py-1 rounded-full">
                0 Credits Remaining
              </span>
              <h2 className="font-serif text-2xl font-bold text-emerald-950 mt-2">
                Purchase Profile Access Credits
              </h2>
              <p className="text-xs sm:text-sm text-stone-600 mt-0.5">
                Each credit permanently unlocks 1 complete matrimonial profile. Credits never expire.
              </p>
            </div>
            <Link
              href="/dashboard/credits"
              className="px-5 py-3 rounded-xl bg-emerald-900 hover:bg-emerald-950 text-white text-xs font-bold inline-flex items-center gap-2 self-start sm:self-center whitespace-nowrap shadow-sm"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              Purchase Credits
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {PROFILE_ACCESS_PACKAGES.map((pkg) => (
              <div
                key={pkg.slug}
                className={`p-5 rounded-2xl border relative flex flex-col justify-between ${
                  pkg.badge === "POPULAR PLAN"
                    ? "bg-[#0A2A1E] text-white border-amber-400"
                    : "bg-[#FDFBF7] text-emerald-950 border-stone-200"
                }`}
              >
                {pkg.badge && (
                  <span className="inline-block self-start mb-2 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-amber-400 text-emerald-950">
                    {pkg.badge}
                  </span>
                )}
                <div>
                  <h3 className="font-serif font-bold text-lg">{pkg.name}</h3>
                  <p className="text-2xl font-serif font-extrabold mt-1">
                    ₹{pkg.priceInr}{" "}
                    <span
                      className={`text-xs font-semibold ${
                        pkg.badge === "POPULAR PLAN" ? "text-amber-300" : "text-emerald-800"
                      }`}
                    >
                      – {pkg.credits} Profile{pkg.credits === 1 ? "" : "s"}
                    </span>
                  </p>
                  <p
                    className={`text-xs mt-1 ${
                      pkg.badge === "POPULAR PLAN" ? "text-amber-200" : "text-stone-600"
                    }`}
                  >
                    {pkg.costPerProfileLabel}
                  </p>
                </div>
                <Link
                  href={`/dashboard/credits?package=${pkg.slug}`}
                  className={`mt-4 py-2.5 px-4 rounded-xl text-center text-xs font-bold block transition-colors ${
                    pkg.badge === "POPULAR PLAN"
                      ? "bg-amber-400 text-emerald-950 hover:bg-amber-300"
                      : "bg-emerald-900 text-white hover:bg-emerald-950"
                  }`}
                >
                  Purchase Credits
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Profiles Grid */}
      {profiles.length === 0 ? (
        <div className="p-16 bg-white rounded-3xl kashmiri-border text-center space-y-4">
          <Users className="w-12 h-12 text-stone-300 mx-auto" />
          <h3 className="font-serif text-2xl font-bold text-emerald-950">
            No Matching Profiles Found
          </h3>
          <p className="text-stone-500 text-sm max-w-md mx-auto">
            Try adjusting your age range, district, education, or profession criteria to explore more verified profiles.
          </p>
          <Link
            href="/discover"
            className="inline-block py-2.5 px-6 rounded-xl font-bold text-xs text-white bg-[#0A2A1E] hover:bg-[#144634]"
          >
            Clear All Filters
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {items.map((item) => (
            <ProfileCard
              key={item.profile.id}
              profile={item.profile}
              currentUserId={currentUserId}
              isUnlocked={item.isUnlocked}
              availableCredits={creditSummary.availableCredits}
              initialShortlisted={item.initialShortlisted}
            />
          ))}
        </div>
      )}
    </div>
  );
}
