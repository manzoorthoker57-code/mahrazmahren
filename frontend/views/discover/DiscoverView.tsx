import Link from "next/link";
import { Coins, FilterX, Search, Sparkles, Users } from "lucide-react";
import { KASHMIR_DISTRICTS, DISCOVER_PROFESSIONS } from "@frontend/lib/constants";
import type { DiscoverCardItem } from "@backend/services/discovery-data";
import { ProfileCard } from "@frontend/components/discovery/ProfileCard";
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
        <form
          method="GET"
          action="/discover"
          className="pt-5 border-t border-amber-400/20 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
        >
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-200 mb-1">
              Seeking
            </label>
            <select
              name="gender"
              defaultValue={params.gender || ""}
              className="w-full p-2.5 bg-white text-stone-900 rounded-xl text-xs font-medium outline-hidden"
            >
              <option value="">All Genders</option>
              <option value="FEMALE">Kashmiri Bride (Female)</option>
              <option value="MALE">Kashmiri Groom (Male)</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-200 mb-1">
                Min Age
              </label>
              <input
                type="number"
                name="minAge"
                min={18}
                max={90}
                defaultValue={params.minAge || ""}
                placeholder="18"
                className="w-full p-2.5 bg-white text-stone-900 rounded-xl text-xs font-medium outline-hidden"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-200 mb-1">
                Max Age
              </label>
              <input
                type="number"
                name="maxAge"
                min={18}
                max={90}
                defaultValue={params.maxAge || ""}
                placeholder="60"
                className="w-full p-2.5 bg-white text-stone-900 rounded-xl text-xs font-medium outline-hidden"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-200 mb-1">
              District
            </label>
            <select
              name="district"
              defaultValue={params.district || ""}
              className="w-full p-2.5 bg-white text-stone-900 rounded-xl text-xs font-medium outline-hidden"
            >
              <option value="">All Districts</option>
              {KASHMIR_DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-200 mb-1">
              Education
            </label>
            <select
              name="education"
              defaultValue={params.education || ""}
              className="w-full p-2.5 bg-white text-stone-900 rounded-xl text-xs font-medium outline-hidden"
            >
              <option value="">Any Degree</option>
              <option value="Doctor">Medical / Doctor</option>
              <option value="Engineering">Engineering</option>
              <option value="Master">Masters Degree</option>
              <option value="Bachelor">Bachelors Degree</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="discover-profession"
              className="block text-[11px] font-bold uppercase tracking-wider text-amber-200 mb-1"
            >
              Profession
            </label>
            <select
              id="discover-profession"
              name="profession"
              defaultValue={params.profession || ""}
              className="w-full p-2.5 bg-white text-stone-900 rounded-xl text-xs font-medium outline-hidden"
            >
              <option value="">Any Profession</option>
              {DISCOVER_PROFESSIONS.map((prof) => (
                <option key={prof} value={prof}>
                  {prof}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end gap-2">
            <button
              type="submit"
              className="flex-1 py-2.5 px-4 kashmiri-gold-gradient hover:brightness-105 text-emerald-950 font-bold rounded-xl text-xs shadow-md transition-all flex items-center justify-center gap-1.5"
            >
              <Search className="w-3.5 h-3.5" />
              Apply Filters
            </button>
            <Link
              href="/discover"
              className="p-2.5 bg-emerald-950 hover:bg-emerald-900 text-amber-300 rounded-xl border border-amber-500/35 flex items-center justify-center"
              title="Reset Filters"
            >
              <FilterX className="w-4 h-4" />
            </Link>
          </div>
        </form>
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
