import { Heart, ShieldCheck, CheckCircle } from "lucide-react";
import { BRAND_NAME } from "@frontend/lib/brand";

export function CommunityGuidelinesView() {
  return (
    <div className="py-16 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
      <div className="border-b border-stone-200 pb-6 space-y-3">
        <span className="text-xs font-bold uppercase tracking-widest text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full">
          Etiquette & Values
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-emerald-950">
          Community Guidelines
        </h1>
        <p className="text-stone-600 text-sm">
          Fostering mutual honor, courtesy, and respect across all communications.
        </p>
      </div>

      <div className="bg-white p-8 sm:p-10 rounded-3xl border border-stone-200 shadow-xs space-y-8 text-stone-700 text-sm sm:text-base leading-relaxed">
        <section className="space-y-3">
          <h2 className="font-serif text-xl font-bold text-emerald-950">1. Politeness in Declining Interests</h2>
          <p>
            Not every alliance will be a mutual match. If a received interest does not align with your preferences, decline it gracefully. Ghosting or disrespectful messages contradict the grace of Kashmiriyat.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-xl font-bold text-emerald-950">2. Truthful Representation</h2>
          <p>
            Members are expected to provide accurate information regarding their educational credentials, marital status, professional employment, and age. Willful misrepresentation results in account termination.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-xl font-bold text-emerald-950">3. Zero Tolerance for Harassment</h2>
          <p>
            Persistent unwanted messaging after a decline, unsolicited vulgar remarks, or aggressive communications are met with permanent platform blacklisting and potential reporting.
          </p>
        </section>
      </div>
    </div>
  );
}
