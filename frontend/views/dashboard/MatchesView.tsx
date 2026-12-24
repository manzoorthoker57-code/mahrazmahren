import Link from "next/link";
import { MessageSquare, Phone, Mail, ShieldCheck, Heart } from "lucide-react";

export function MatchesView({
  matches,
}: {
  matches: Array<{ id: string; partner: any; age: number }>;
}) {
  return (
    <div className="py-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
      <div>
        <span className="text-xs font-bold uppercase tracking-widest text-amber-800 bg-amber-100 px-3 py-1 rounded-full">
          Mutual Alliances
        </span>
        <h1 className="font-serif text-3xl font-bold text-emerald-950 mt-1">
          Connected Mutual Matches ({matches.length})
        </h1>
        <p className="text-stone-600 text-sm">
          Profiles where both sides have expressed mutual acceptance. Direct communications and family contacts are unlocked.
        </p>
      </div>

      {matches.length === 0 ? (
        <div className="bg-white p-12 rounded-3xl border border-stone-200 text-center space-y-3">
          <Heart className="w-10 h-10 text-stone-300 mx-auto" />
          <h3 className="font-serif font-bold text-lg text-emerald-950">No Mutual Matches Yet</h3>
          <p className="text-stone-500 text-xs max-w-sm mx-auto">
            When you accept a received interest or another member accepts your interest, your mutual connection will appear here.
          </p>
          <Link
            href="/discover"
            className="inline-block mt-2 py-2 px-6 rounded-xl font-bold text-xs text-white bg-[#0F382A]"
          >
            Explore Compatible Profiles
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {matches.map(({ id, partner, age }) => {
            const profile = partner.profile;
            const photo =
              profile?.photos[0]?.url ||
              "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400";

            return (
              <div
                key={id}
                className="bg-white p-6 rounded-3xl border border-stone-200 shadow-xs hover:border-amber-400 transition-all flex flex-col justify-between space-y-4"
              >
                <div className="flex items-start gap-4">
                  <img
                    src={photo}
                    alt={partner.fullName}
                    className="w-16 h-16 rounded-2xl object-cover border-2 border-amber-300 flex-shrink-0"
                  />
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5">
                      <h3 className="font-serif font-bold text-lg text-emerald-950">
                        {partner.fullName}
                      </h3>
                      {profile?.isVerified && (
                        <span title="Verified">
                          <ShieldCheck className="w-4 h-4 text-emerald-700" />
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-stone-600">
                      {age} yrs • {profile?.district}, Kashmir • {profile?.profession}
                    </p>
                    <p className="text-xs text-stone-500">{profile?.highestEducation}</p>
                  </div>
                </div>

                <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-200/80 text-xs space-y-1.5 text-emerald-950">
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-emerald-800" />
                    <span>Phone: <strong>{partner.phone || "+91 94190XXXXX"}</strong></span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-emerald-800" />
                    <span>Email: <strong>{partner.email}</strong></span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-stone-100">
                  <Link
                    href={`/profiles/${profile?.id}`}
                    className="py-2.5 text-center text-xs font-bold text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-xl transition-colors"
                  >
                    View Profile
                  </Link>
                  <Link
                    href="/dashboard/messages"
                    className="py-2.5 text-center text-xs font-bold text-white bg-[#0F382A] hover:bg-[#164E3A] rounded-xl transition-colors flex items-center justify-center gap-1.5 shadow-xs"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-amber-300" />
                    Open Chat
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
