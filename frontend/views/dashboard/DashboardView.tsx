import Link from "next/link";
import {
  Heart,
  MessageSquare,
  Sparkles,
  ShieldCheck,
  Compass,
  Bookmark,
  Edit,
  Crown,
  Coins,
  CreditCard,
  Unlock,
  FileImage,
} from "lucide-react";
import {
  PACKAGE_PURCHASE_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  type PackagePurchaseStatusValue,
  type PaymentMethodValue,
} from "@frontend/lib/payment-config";

export interface DashboardViewProps {
  user: any;
  userAge: number;
  receivedInterestsCount: number;
  mutualMatchesCount: number;
  shortlistsCount: number;
  unreadMessagesCount: number;
  creditSummary?: {
    availableCredits: number;
    totalCreditsPurchased: number;
    profilesUnlockedCount: number;
  };
  unlockedProfiles?: Array<{
    id: string;
    createdAt: string | Date;
    targetProfile: {
      id: string;
      district: string;
      user: {
        id: string;
        fullName: string;
      };
    };
  }>;
  packagePaymentHistory?: Array<{
    id: string;
    packageSlug: string;
    packageName: string;
    amount: number;
    creditsRequested: number;
    paymentMethod: PaymentMethodValue;
    recipientName: string;
    transactionReference: string;
    screenshotUrl: string;
    status: PackagePurchaseStatusValue;
    rejectionReason: string | null;
    createdAt: string | Date;
  }>;
  recentReceivedInterests: any[];
}

export function DashboardView({
  user,
  userAge,
  receivedInterestsCount,
  mutualMatchesCount,
  shortlistsCount,
  unreadMessagesCount,
  creditSummary = {
    availableCredits: user?.profileCreditsAvailable ?? 0,
    totalCreditsPurchased: user?.profileCreditsPurchased ?? 0,
    profilesUnlockedCount: 0,
  },
  unlockedProfiles = [],
  packagePaymentHistory = [],
  recentReceivedInterests,
}: DashboardViewProps) {
  const profile = user.profile;
  const completion = profile?.completionPercentage || 40;
  const plan = user.subscription?.plan?.name || "Free Chinar";
  const defaultPlaceholderPhoto =
    user.gender === "FEMALE"
      ? "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400"
      : "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400";
  const primaryProfilePhotoUrl =
    profile?.photos?.find((p: any) => p.isPrimary)?.url ||
    profile?.photos?.[0]?.url ||
    defaultPlaceholderPhoto;

  return (
    <div className="py-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
      {/* Welcome Header Card */}
      <div className="bg-gradient-to-r from-[#0F382A] via-[#164E3A] to-[#0B281E] text-white p-8 sm:p-10 rounded-3xl border border-amber-500/30 shadow-lg relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="flex items-start sm:items-center gap-4 sm:gap-5">
            <Link
              href="/dashboard/profile/wizard"
              title="Manage Profile Photos"
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 border-amber-300 shadow-lg bg-emerald-950 shrink-0 block hover:opacity-95 transition-opacity"
            >
              <img
                src={primaryProfilePhotoUrl}
                alt={`${user.fullName} profile photo`}
                className="w-full h-full object-cover"
              />
            </Link>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-xs font-bold uppercase tracking-widest text-amber-300 bg-emerald-950/80 px-3 py-1 rounded-full border border-amber-400/30">
                  Rishtay Apni Kashmiriyat Ke Saath
                </span>
                {profile?.isVerified && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-300 bg-amber-950/60 px-2.5 py-1 rounded-full border border-amber-400/40">
                    <ShieldCheck className="w-3.5 h-3.5" /> Verified
                  </span>
                )}
              </div>

              <h1 className="font-serif text-3xl sm:text-4xl font-bold text-amber-50">
                Welcome back, {user.fullName}
              </h1>
              <p className="text-stone-300 text-sm">
                {userAge} yrs • {profile?.district || "Kashmir"}, {profile?.highestEducation || "Graduate"} • {profile?.profession || "Member"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/dashboard/profile/wizard"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-xs sm:text-sm text-emerald-950 bg-amber-400 hover:bg-amber-300 shadow-md transition-all"
            >
              <Edit className="w-4 h-4" />
              Edit My Profile
            </Link>
            <Link
              href="/discover"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-xs sm:text-sm text-white bg-white/10 hover:bg-white/20 border border-white/20 transition-all"
            >
              <Compass className="w-4 h-4 text-amber-300" />
              Find Your Matches
            </Link>
          </div>
        </div>

        {/* Profile Completion Bar */}
        <div className="mt-8 pt-6 border-t border-emerald-800/80 relative z-10">
          <div className="flex items-center justify-between text-xs font-medium text-stone-300 mb-2">
            <span>Profile Completion Strength</span>
            <span className="font-bold text-amber-300">{completion}%</span>
          </div>
          <div className="w-full bg-emerald-950/80 rounded-full h-3 overflow-hidden border border-emerald-800">
            <div
              className="bg-gradient-to-r from-amber-400 to-amber-300 h-full rounded-full transition-all duration-500"
              style={{ width: `${completion}%` }}
            />
          </div>
          {completion < 90 && (
            <p className="text-xs text-amber-200/80 mt-2">
              Tip: Complete your family background and partner preferences to unlock 3x higher compatibility score.
            </p>
          )}
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
        <Link
          href="/dashboard/interests"
          className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs hover:border-amber-400 transition-all flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Interests Received
            </span>
            <span className="p-2 bg-emerald-50 text-emerald-800 rounded-xl group-hover:bg-emerald-900 group-hover:text-amber-300 transition-colors">
              <Heart className="w-4 h-4" />
            </span>
          </div>
          <p className="font-serif text-3xl font-bold text-emerald-950 mt-4">
            {receivedInterestsCount}
          </p>
          <span className="text-xs text-amber-700 font-medium mt-1">Pending Responses →</span>
        </Link>

        <Link
          href="/dashboard/matches"
          className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs hover:border-amber-400 transition-all flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Mutual Matches
            </span>
            <span className="p-2 bg-amber-50 text-amber-800 rounded-xl group-hover:bg-[#0F382A] group-hover:text-amber-300 transition-colors">
              <Sparkles className="w-4 h-4" />
            </span>
          </div>
          <p className="font-serif text-3xl font-bold text-emerald-950 mt-4">
            {mutualMatchesCount}
          </p>
          <span className="text-xs text-emerald-800 font-medium mt-1">Connected Families →</span>
        </Link>

        <Link
          href="/dashboard/messages"
          className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs hover:border-amber-400 transition-all flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Unread Messages
            </span>
            <span className="p-2 bg-emerald-50 text-emerald-800 rounded-xl group-hover:bg-[#0F382A] group-hover:text-amber-300 transition-colors">
              <MessageSquare className="w-4 h-4" />
            </span>
          </div>
          <p className="font-serif text-3xl font-bold text-emerald-950 mt-4">
            {unreadMessagesCount}
          </p>
          <span className="text-xs text-stone-600 font-medium mt-1">Chat Center →</span>
        </Link>

        <Link
          href="/dashboard/shortlist"
          className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs hover:border-amber-400 transition-all flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Shortlisted Profiles
            </span>
            <span className="p-2 bg-stone-100 text-stone-700 rounded-xl group-hover:bg-[#0F382A] group-hover:text-amber-300 transition-colors">
              <Bookmark className="w-4 h-4" />
            </span>
          </div>
          <p className="font-serif text-3xl font-bold text-emerald-950 mt-4">
            {shortlistsCount}
          </p>
          <span className="text-xs text-stone-600 font-medium mt-1">Saved Candidates →</span>
        </Link>
      </div>

      {/* Main Content Columns: Pending Interests & Active Matches */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Received Interests */}
        <div className="lg:col-span-7 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-bold text-emerald-950">
              Received Interests ({receivedInterestsCount})
            </h2>
            <Link
              href="/dashboard/interests"
              className="text-xs font-bold text-emerald-900 hover:text-amber-700"
            >
              View All →
            </Link>
          </div>

          {recentReceivedInterests.length === 0 ? (
            <div className="bg-white p-8 rounded-3xl border border-stone-200 text-center space-y-3">
              <Heart className="w-10 h-10 text-stone-300 mx-auto" />
              <h3 className="font-serif font-bold text-emerald-950">No Pending Interests</h3>
              <p className="text-stone-500 text-xs max-w-sm mx-auto">
                Discover verified profiles and express interest to start meaningful conversations.
              </p>
              <Link
                href="/discover"
                className="inline-block mt-2 py-2.5 px-5 bg-[#0F382A] text-white rounded-xl text-xs font-bold"
              >
                Find Your Matches
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {recentReceivedInterests.map((interest) => {
                const sProfile = interest.sender.profile;
                const sAge = interest.senderAge;
                const sPhoto = sProfile?.photos[0]?.url || "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400";

                return (
                  <div
                    key={interest.id}
                    className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4">
                      <img
                        src={sPhoto}
                        alt={interest.sender.fullName}
                        className="w-14 h-14 rounded-2xl object-cover border border-amber-300"
                      />
                      <div>
                        <h4 className="font-serif font-bold text-base text-emerald-950">
                          {interest.sender.fullName}
                        </h4>
                        <p className="text-xs text-stone-500">
                          {sAge} yrs • {sProfile?.district || "Kashmir"} • {sProfile?.profession}
                        </p>
                        {interest.message && (
                          <p className="text-xs text-stone-600 italic mt-1 line-clamp-1">
                            &ldquo;{interest.message}&rdquo;
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/dashboard/interests`}
                        className="px-3.5 py-2 text-xs font-bold bg-[#0F382A] hover:bg-[#164E3A] text-white rounded-xl transition-colors shadow-xs"
                      >
                        Respond
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Profile Access Credits, Membership & Controls */}
        <div className="lg:col-span-5 space-y-6">
          {/* Profile Credits Wallet Card */}
          <div className="bg-gradient-to-br from-[#0A2A1E] via-[#0F382A] to-[#144634] text-white p-6 rounded-3xl border border-amber-400/35 shadow-lg space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-emerald-800/80">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <Coins className="w-4 h-4" />
                Profile Access Credits
              </span>
              <span className="px-3 py-1 rounded-full bg-amber-400 text-emerald-950 text-xs font-extrabold">
                {`Available Credits: ${creditSummary.availableCredits} / ${creditSummary.totalCreditsPurchased}`}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-2xl bg-emerald-950/70 border border-emerald-800">
                <span className="text-[10px] uppercase tracking-wider text-stone-300 block">
                  Available Profile Credits
                </span>
                <p className="font-serif text-2xl font-bold text-amber-300 mt-1">
                  {creditSummary.availableCredits}
                </p>
              </div>
              <div className="p-3 rounded-2xl bg-emerald-950/70 border border-emerald-800">
                <span className="text-[10px] uppercase tracking-wider text-stone-300 block">
                  Total Credits Purchased
                </span>
                <p className="font-serif text-2xl font-bold text-white mt-1">
                  {creditSummary.totalCreditsPurchased}
                </p>
              </div>
              <div className="p-3 rounded-2xl bg-emerald-950/70 border border-emerald-800">
                <span className="text-[10px] uppercase tracking-wider text-stone-300 block">
                  Profiles Unlocked
                </span>
                <p className="font-serif text-2xl font-bold text-emerald-300 mt-1">
                  {creditSummary.profilesUnlockedCount}
                </p>
              </div>
            </div>

            <Link
              href="/dashboard/credits"
              className="block w-full py-3 text-center text-xs font-bold text-emerald-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition-colors shadow-sm"
            >
              Purchase More Credits
            </Link>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                Membership Tier
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-900 border border-amber-300 rounded-full text-xs font-bold">
                <Crown className="w-3.5 h-3.5 text-amber-600" />
                {plan}
              </span>
            </div>

            <p className="text-xs text-stone-600 leading-relaxed">
              Unlock direct family telephone access, unlimited interests, and priority profile spotlight with Kashmir Emerald membership.
            </p>

            <Link
              href="/pricing"
              className="block w-full py-2.5 text-center text-xs font-bold text-emerald-950 bg-stone-100 hover:bg-amber-100 rounded-xl transition-colors border border-stone-200"
            >
              Upgrade Membership
            </Link>
          </div>

          {/* Permanently Unlocked Profiles & Payment History */}
          {unlockedProfiles.length > 0 && (
            <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-xs space-y-3">
              <h4 className="font-serif font-bold text-sm text-emerald-950 flex items-center gap-2">
                <Unlock className="w-4 h-4 text-emerald-800" />
                Unlocked Profiles ({creditSummary.profilesUnlockedCount})
              </h4>
              <div className="space-y-2">
                {unlockedProfiles.map((u) => (
                  <Link
                    key={u.id}
                    href={`/profiles/${u.targetProfile.id}`}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-[#FDFBF7] border border-stone-200 text-xs hover:border-amber-400 transition-colors"
                  >
                    <div>
                      <p className="font-bold text-emerald-950">
                        {u.targetProfile.user.fullName}
                      </p>
                      <p className="text-[11px] text-stone-500">
                        {u.targetProfile.district}
                      </p>
                    </div>
                    <span className="font-bold text-emerald-800">View Full Profile →</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Payment History */}
          <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-serif font-bold text-sm text-emerald-950 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-amber-700" />
                Payment History
              </h4>
              <Link
                href="/dashboard/credits"
                className="text-[11px] font-bold text-emerald-900 hover:underline"
              >
                Buy Credits →
              </Link>
            </div>
            {packagePaymentHistory.length === 0 ? (
              <p className="text-xs text-stone-500">
                No package purchases submitted yet. Credits never expire once approved.
              </p>
            ) : (
              <div className="space-y-2.5">
                {packagePaymentHistory.slice(0, 5).map((p) => (
                  <div
                    key={p.id}
                    className="p-3 rounded-xl bg-[#FDFBF7] border border-stone-200 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-emerald-950">
                        {p.packageName} &middot; ₹{p.amount} ({p.creditsRequested} Credits)
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          p.status === "APPROVED"
                            ? "bg-emerald-100 text-emerald-900"
                            : p.status === "REJECTED"
                              ? "bg-red-100 text-red-900"
                              : "bg-amber-100 text-amber-900"
                        }`}
                      >
                        {PACKAGE_PURCHASE_STATUS_LABELS[p.status]}
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-600">
                      {PAYMENT_METHOD_LABELS[p.paymentMethod]} ({p.recipientName}) &middot; UTR:{" "}
                      <span className="font-mono font-bold">{p.transactionReference}</span>
                    </p>
                    <div className="flex items-center justify-between text-[11px]">
                      <a
                        href={p.screenshotUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-emerald-900 font-semibold hover:underline"
                      >
                        <FileImage className="w-3 h-3" /> Receipt
                      </a>
                      {p.status === "REJECTED" && (
                        <Link
                          href={`/dashboard/credits?resubmit=${p.id}`}
                          className="font-bold text-red-700 hover:underline"
                        >
                          Resubmit →
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick Account Controls */}
          <div className="bg-[#FAF8F5] p-6 rounded-3xl border border-stone-200 space-y-3 text-xs">
            <h4 className="font-serif font-bold text-sm text-emerald-950">
              Profile & Privacy Controls
            </h4>
            <div className="space-y-2">
              <Link
                href="/dashboard/profile/wizard"
                className="flex items-center justify-between p-2.5 bg-white rounded-xl border border-stone-200 text-stone-800 hover:text-emerald-900 font-semibold"
              >
                <span>Edit My Profile</span>
                <ChevronRight className="w-4 h-4 text-stone-400" />
              </Link>
              <Link
                href="/dashboard/settings"
                className="flex items-center justify-between p-2.5 bg-white rounded-xl border border-stone-200 text-stone-800 hover:text-emerald-900"
              >
                <span>Privacy & Safety Settings</span>
                <ChevronRight className="w-4 h-4 text-stone-400" />
              </Link>
              <Link
                href="/dashboard/notifications"
                className="flex items-center justify-between p-2.5 bg-white rounded-xl border border-stone-200 text-stone-800 hover:text-emerald-900"
              >
                <span>Notification Preferences</span>
                <ChevronRight className="w-4 h-4 text-stone-400" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ChevronRight({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M9 18l6-6-6-6" />
    </svg>
  );
}
