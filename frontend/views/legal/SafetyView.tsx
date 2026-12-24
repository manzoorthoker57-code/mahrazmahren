import { ShieldCheck, Eye, PhoneCall, AlertTriangle, Home } from "lucide-react";
import { BRAND_NAME } from "@frontend/lib/brand";

export function SafetyView() {
  return (
    <div className="py-16 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
      <div className="border-b border-stone-200 pb-6 space-y-3">
        <span className="text-xs font-bold uppercase tracking-widest text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full">
          Dignity & Security
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-emerald-950">
          Matrimonial Safety Guidelines
        </h1>
        <p className="text-stone-600 text-sm">
          Best practices for Kashmiri individuals and families navigating the matrimonial process.
        </p>
      </div>

      <div className="bg-white p-8 sm:p-10 rounded-3xl border border-stone-200 shadow-xs space-y-8 text-stone-700 text-sm sm:text-base leading-relaxed">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-900 flex items-center justify-center flex-shrink-0">
            <Home className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="font-serif font-bold text-lg text-emerald-950">Involve Elders and Family Early</h3>
            <p className="text-stone-600 text-sm">
              In Kashmiri tradition, family involvement provides wisdom and emotional protection. Introduce respected family members early in the interaction.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center flex-shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="font-serif font-bold text-lg text-emerald-950">Never Transfer Financial Resources</h3>
            <p className="text-stone-600 text-sm">
              Genuine matrimonial prospects will never request money, emergency bank transfers, or cryptocurrency under any circumstances. If anyone asks for funds, report them immediately.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-900 flex items-center justify-center flex-shrink-0">
            <Eye className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="font-serif font-bold text-lg text-emerald-950">Conduct Independent Verification</h3>
            <p className="text-stone-600 text-sm">
              Verify employment credentials, ancestral ties, and educational achievements through mutually known family circles and community networks before committing.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center flex-shrink-0">
            <PhoneCall className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="font-serif font-bold text-lg text-emerald-950">Public or Family-Centered In-Person Meetings</h3>
            <p className="text-stone-600 text-sm">
              When meeting prospective partners, arrange formal family visits or meet in comfortable public locations accompanied by elders or trusted companions.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
