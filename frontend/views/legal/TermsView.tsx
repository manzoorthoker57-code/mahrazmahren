import { AlertCircle } from "lucide-react";
import { BRAND_NAME } from "@frontend/lib/brand";

export function TermsView() {
  return (
    <div className="py-16 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
      <div className="border-b border-stone-200 pb-6 space-y-3">
        <span className="text-xs font-bold uppercase tracking-widest text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full">
          Member Agreement
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-emerald-950">
          Terms of Service
        </h1>
        <p className="text-stone-500 text-sm">Effective: October 2026</p>
      </div>

      <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3 text-amber-900 text-xs">
        <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-amber-700" />
        <div>
          <p className="font-bold">Legal Draft Notice</p>
          <p className="text-stone-700">
            These terms represent the preliminary conditions of use and are subject to final jurisdictional review prior to public commercial launch.
          </p>
        </div>
      </div>

      <div className="bg-white p-8 sm:p-10 rounded-3xl border border-stone-200 shadow-xs space-y-8 text-stone-700 text-sm sm:text-base leading-relaxed">
        <section className="space-y-3">
          <h2 className="font-serif text-xl font-bold text-emerald-950">1. Eligibility & Age Restriction</h2>
          <p>
            Membership on {BRAND_NAME} is strictly restricted to individuals who are at least <strong>18 years of age</strong> (or the legal age of majority in your jurisdiction). By registering, you legally attest that you are of marriageable age and legally capable of entering a matrimonial covenant.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-xl font-bold text-emerald-950">2. Sacred Matrimonial Purpose</h2>
          <p>
            {BRAND_NAME} exists solely for genuine matrimonial alliances. Using the platform for dating, business solicitations, commercial advertising, or harassment is strictly forbidden and constitutes grounds for immediate lifetime suspension.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-xl font-bold text-emerald-950">3. Verification & Independent Diligence</h2>
          <p>
            While {BRAND_NAME} conducts administrative screening of profiles and verifies contact information, users and their families are strongly encouraged to perform independent family background verification prior to finalizing matrimonial commitments.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-xl font-bold text-emerald-950">4. Community Decorum & Respect</h2>
          <p>
            All messages, profile bios, and interactions must adhere to the high cultural ethics of Kashmiriyat. Abusive language, defamation, misrepresentation of credentials, or unsolicited harassment will be met with immediate escalation and potential reporting to cyber authorities.
          </p>
        </section>
      </div>
    </div>
  );
}
