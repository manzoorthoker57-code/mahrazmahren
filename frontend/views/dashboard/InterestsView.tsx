import { InterestsTabs } from "./InterestsTabs";

export function InterestsView({
  receivedInterests,
  sentInterests,
}: {
  receivedInterests: any[];
  sentInterests: any[];
}) {
  return (
    <div className="py-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
      <div>
        <span className="text-xs font-bold uppercase tracking-widest text-amber-800 bg-amber-100 px-3 py-1 rounded-full">
          Connection Requests
        </span>
        <h1 className="font-serif text-3xl font-bold text-emerald-950 mt-2">
          Matrimonial Interests
        </h1>
        <p className="text-stone-600 text-sm">
          Review connection requests with family dignity and mutual respect.
        </p>
      </div>

      <InterestsTabs
        receivedInterests={receivedInterests}
        sentInterests={sentInterests}
      />
    </div>
  );
}
