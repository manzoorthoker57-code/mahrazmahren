import Link from "next/link";
import { Bookmark } from "lucide-react";
import { ProfileCard } from "@frontend/components/discovery/ProfileCard";

export function ShortlistView({
  currentUserId,
  availableCredits = 0,
  items,
}: {
  currentUserId: string;
  availableCredits?: number;
  items: Array<{
    id: string;
    profile: {
      id: string;
      userId: string;
      district: string;
      user: {
        id: string;
        fullName: string;
      };
    };
    isUnlocked?: boolean;
  }>;
}) {
  return (
    <div className="py-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
      <div>
        <span className="text-xs font-bold uppercase tracking-widest text-amber-800 bg-amber-100 px-3 py-1 rounded-full">
          Saved Profiles
        </span>
        <h1 className="font-serif text-3xl font-bold text-emerald-950 mt-1">
          Shortlisted Profiles ({items.length})
        </h1>
        <p className="text-stone-600 text-sm">
          Bookmark candidates for future reference or family consultation.
        </p>
      </div>

      {items.length === 0 ? (
        <div className="bg-white p-12 rounded-3xl border border-stone-200 text-center space-y-3">
          <Bookmark className="w-10 h-10 text-stone-300 mx-auto" />
          <h3 className="font-serif font-bold text-lg text-emerald-950">No Saved Profiles</h3>
          <p className="text-stone-500 text-xs max-w-sm mx-auto">
            When browsing Find Your Matches, click the bookmark icon to save profiles here.
          </p>
          <Link
            href="/discover"
            className="inline-block mt-2 py-2 px-6 rounded-xl font-bold text-xs text-white bg-[#0F382A]"
          >
            Find Your Matches
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {items.map((item) => (
            <ProfileCard
              key={item.id}
              profile={item.profile}
              currentUserId={currentUserId}
              isUnlocked={item.isUnlocked}
              availableCredits={availableCredits}
              initialShortlisted={true}
            />
          ))}
        </div>
      )}
    </div>
  );
}
