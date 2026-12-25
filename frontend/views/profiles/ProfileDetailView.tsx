import Link from "next/link";
import { BRAND_NAME } from "@frontend/lib/brand";
import {
  ShieldCheck,
  Heart,
  MapPin,
  GraduationCap,
  Briefcase,
  Users,
  Lock,
  Sparkles,
  ArrowLeft,
  Compass,
  Phone,
  Mail,
} from "lucide-react";
import { ProfileActions } from "@frontend/components/discovery/ProfileActions";

export function ProfileDetailView({
  profile,
  age,
  isMutualMatch,
  compatibility,
  isAuthenticated = false,
  isOwnProfile = false,
  hasApprovedUnlock = false,
  isAdmin = false,
  hasShortlisted = false,
  interestSummary = null,
}: {
  profile: any;
  age: number;
  isMutualMatch: boolean;
  compatibility: { totalScore: number } | null;
  isAuthenticated?: boolean;
  isOwnProfile?: boolean;
  hasApprovedUnlock?: boolean;
  isAdmin?: boolean;
  hasShortlisted?: boolean;
  interestSummary?: {
    id: string;
    status: string;
    direction: "SENT" | "RECEIVED";
  } | null;
}) {
  const primaryPhoto =
    profile.photos.find((p: any) => p.isPrimary)?.url ||
    profile.photos[0]?.url ||
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400";

  return (
    <div className="py-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 kv-animate-fade-up">
      {/* Back button */}
      <div>
        <Link
          href="/discover"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-950 hover:text-amber-700 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Find Your Matches
        </Link>
      </div>

      {/* Main Profile Header Card */}
      <div className="bg-white rounded-3xl kashmiri-border shadow-xl overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 p-6 sm:p-10 items-center">
          {/* Portrait Column */}
          <div className="md:col-span-5 flex flex-col items-center">
            <div className="w-56 h-56 sm:w-64 sm:h-64 rounded-3xl overflow-hidden border-4 border-amber-300 shadow-xl bg-stone-100 relative">
              <img
                src={primaryPhoto}
                alt={profile.user.fullName}
                className="w-full h-full object-cover"
              />
              {profile.isVerified && (
                <div className="absolute top-3 right-3 bg-emerald-900/90 text-amber-300 text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 border border-amber-400/40">
                  <ShieldCheck className="w-3.5 h-3.5" /> Verified
                </div>
              )}
            </div>
          </div>

          {/* Details Column */}
          <div className="md:col-span-7 space-y-4">
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-widest text-amber-800 bg-amber-100 px-3 py-1 rounded-full">
                Profile Created By: {profile.profileCreatedBy}
              </span>
              <h1 className="font-serif text-3xl sm:text-4xl font-bold text-emerald-950 pt-1">
                {profile.user.fullName}
              </h1>
              <p className="text-stone-600 text-sm font-medium">
                {age} Years • {profile.height} cm • {profile.maritalStatus.replace("_", " ")}
              </p>
            </div>

            <p className="text-stone-700 text-sm italic leading-relaxed bg-[#FAF7F0] p-4 rounded-2xl border border-stone-200">
              &ldquo;{profile.headline || profile.bio}&rdquo;
            </p>

            <div className="flex flex-wrap items-center gap-4 text-xs text-stone-600 pt-1">
              <div className="flex items-center gap-1.5 font-medium">
                <MapPin className="w-4 h-4 text-emerald-800" />
                <span>{profile.city || profile.district}, Kashmir</span>
              </div>
              <div className="flex items-center gap-1.5 font-medium">
                <GraduationCap className="w-4 h-4 text-emerald-800" />
                <span>{profile.highestEducation}</span>
              </div>
              <div className="flex items-center gap-1.5 font-medium">
                <Briefcase className="w-4 h-4 text-emerald-800" />
                <span>{profile.profession}</span>
              </div>
            </div>

            {/* Compatibility Summary */}
            {compatibility && (
              <div className="pt-2">
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-950 border border-emerald-200 rounded-xl text-xs font-bold">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>Estimated Compatibility Score: {compatibility.totalScore}%</span>
                </div>
              </div>
            )}

            <ProfileActions
              profileId={profile.id}
              targetUserId={profile.userId}
              targetName={profile.user.fullName}
              isAuthenticated={isAuthenticated}
              isOwnProfile={isOwnProfile}
              isMutualMatch={isMutualMatch}
              initialShortlisted={hasShortlisted}
              initialInterest={interestSummary}
            />
          </div>
        </div>
      </div>

      {/* Profile Deep Sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Kashmiri Roots & Location */}
        <div className="bg-white p-8 rounded-3xl border border-stone-200 shadow-xs space-y-4">
          <h3 className="font-serif text-lg font-bold text-emerald-950 border-b border-stone-100 pb-3 flex items-center gap-2">
            <Compass className="w-4 h-4 text-amber-600" />
            Kashmiri Identity &amp; Regional Heritage
          </h3>
          <div className="space-y-3 text-xs sm:text-sm">
            <div className="flex justify-between py-1 border-b border-stone-50">
              <span className="text-stone-500">Kashmiri District:</span>
              <span className="font-semibold text-emerald-950">{profile.district}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-stone-50">
              <span className="text-stone-500">City / Tehsil:</span>
              <span className="font-semibold text-emerald-950">{profile.city || "Kashmir Valley"}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-stone-50">
              <span className="text-stone-500">Ancestral Roots:</span>
              <span className="font-semibold text-emerald-950">{profile.nativePlace || "Kashmir"}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-stone-50">
              <span className="text-stone-500">Community:</span>
              <span className="font-semibold text-emerald-950">{profile.community}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-stone-50">
              <span className="text-stone-500">Mother Tongue:</span>
              <span className="font-semibold text-emerald-950">{profile.motherTongue}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-stone-500">Languages Spoken:</span>
              <span className="font-semibold text-emerald-950">{profile.languagesKnown}</span>
            </div>
          </div>
        </div>

        {/* Education & Career */}
        <div className="bg-white p-8 rounded-3xl border border-stone-200 shadow-xs space-y-4">
          <h3 className="font-serif text-lg font-bold text-emerald-950 border-b border-stone-100 pb-3 flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-amber-600" />
            Education &amp; Career Details
          </h3>
          <div className="space-y-3 text-xs sm:text-sm">
            <div className="flex justify-between py-1 border-b border-stone-50">
              <span className="text-stone-500">Highest Degree:</span>
              <span className="font-semibold text-emerald-950">{profile.highestEducation}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-stone-50">
              <span className="text-stone-500">Institution:</span>
              <span className="font-semibold text-emerald-950">{profile.institution || "Prestigious Institution"}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-stone-50">
              <span className="text-stone-500">Profession:</span>
              <span className="font-semibold text-emerald-950">{profile.profession}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-stone-50">
              <span className="text-stone-500">Employment Sector:</span>
              <span className="font-semibold text-emerald-950">{profile.employmentType.replace("_", " ")}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-stone-500">Annual Income:</span>
              <span className="font-semibold text-emerald-950">
                {profile.incomePrivate ? "Confidential (Protected by settings)" : profile.annualIncome}
              </span>
            </div>
          </div>
        </div>

        {/* Family Details */}
        <div className="bg-white p-8 rounded-3xl border border-stone-200 shadow-xs space-y-4">
          <h3 className="font-serif text-lg font-bold text-emerald-950 border-b border-stone-100 pb-3 flex items-center gap-2">
            <Users className="w-4 h-4 text-amber-600" />
            Family Background
          </h3>
          <div className="space-y-3 text-xs sm:text-sm">
            <div className="flex justify-between py-1 border-b border-stone-50">
              <span className="text-stone-500">Family Type:</span>
              <span className="font-semibold text-emerald-950">{profile.familyType} Family</span>
            </div>
            <div className="flex justify-between py-1 border-b border-stone-50">
              <span className="text-stone-500">Family Values:</span>
              <span className="font-semibold text-emerald-950">{profile.familyValues}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-stone-50">
              <span className="text-stone-500">Father&apos;s Profession:</span>
              <span className="font-semibold text-emerald-950">{profile.fathersOccupation || "Respected Professional"}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-stone-50">
              <span className="text-stone-500">Mother&apos;s Profession:</span>
              <span className="font-semibold text-emerald-950">{profile.mothersOccupation || "Homemaker / Educator"}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-stone-500">Siblings:</span>
              <span className="font-semibold text-emerald-950">{profile.siblingsDetails || "Family details available"}</span>
            </div>
          </div>
        </div>

        {/* Lifestyle & Faith */}
        <div className="bg-white p-8 rounded-3xl border border-stone-200 shadow-xs space-y-4">
          <h3 className="font-serif text-lg font-bold text-emerald-950 border-b border-stone-100 pb-3 flex items-center gap-2">
            <Heart className="w-4 h-4 text-amber-600" />
            Lifestyle &amp; Marital Intentions
          </h3>
          <div className="space-y-3 text-xs sm:text-sm">
            <div className="flex justify-between py-1 border-b border-stone-50">
              <span className="text-stone-500">Dietary Habits:</span>
              <span className="font-semibold text-emerald-950">{profile.diet}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-stone-50">
              <span className="text-stone-500">Smoking / Drinking:</span>
              <span className="font-semibold text-emerald-950">{profile.smoking} / {profile.drinking}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-stone-50">
              <span className="text-stone-500">Religious Practice:</span>
              <span className="font-semibold text-emerald-950">{profile.religiousPractice}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-stone-500">Hobbies:</span>
              <span className="font-semibold text-emerald-950">{profile.hobbies || "Cultural literature, travel"}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Contact Privacy Shield Section */}
      <div className="kashmiri-gradient kv-khatamband-bg text-white p-8 rounded-3xl border border-amber-500/35 space-y-4 shadow-xl">
        <div className="flex items-center gap-3">
          <Lock className="w-6 h-6 text-amber-400" />
          <div>
            <h3 className="font-serif font-bold text-xl text-amber-100">
              Contact &amp; Communication Privacy Shield
            </h3>
            <p className="text-xs text-stone-300">
              Strictly protected according to {BRAND_NAME} dignity standards
            </p>
          </div>
        </div>

        {isMutualMatch || isOwnProfile || hasApprovedUnlock || isAdmin ? (
          <div className="p-4 bg-emerald-950/80 rounded-2xl border border-amber-400/30 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="flex items-center gap-3">
              <Phone className="w-5 h-5 text-amber-400" />
              <div>
                <p className="text-xs text-stone-400">Verified Contact Phone:</p>
                <p className="font-bold text-white">
                  {profile.user.phone || "Protected by settings"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="w-5 h-5 text-amber-400" />
              <div>
                <p className="text-xs text-stone-400">Verified Family Email:</p>
                <p className="font-bold text-white">
                  {profile.user.email || "Protected by settings"}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-xs sm:text-sm text-stone-200 leading-relaxed">
            Direct family telephone numbers and emails remain concealed until both parties mutually accept an interest request. Use the Express Interest button above to respectfully introduce yourself to {profile.user.fullName}.
          </p>
        )}
      </div>
    </div>
  );
}
