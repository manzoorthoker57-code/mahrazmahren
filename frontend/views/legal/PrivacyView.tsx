import { Shield, AlertCircle } from "lucide-react";
import { BRAND_NAME, BRAND_SUPPORT_EMAIL } from "@frontend/lib/brand";

export function PrivacyView() {
  return (
    <div className="py-16 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
      <div className="border-b border-stone-200 pb-6 space-y-3">
        <span className="text-xs font-bold uppercase tracking-widest text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full">
          Data Governance & Confidentiality
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-emerald-950">
          Privacy Policy
        </h1>
        <p className="text-stone-500 text-sm">Last Updated: October 2026 • Effective for all members</p>
      </div>

      <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3 text-amber-900 text-xs">
        <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-amber-700" />
        <div>
          <p className="font-bold">Legal Review Notice</p>
          <p className="text-stone-700">
            This document represents the operational privacy framework for {BRAND_NAME}. Final statutory compliance review by local counsel is scheduled prior to public commercial scaling.
          </p>
        </div>
      </div>

      <div className="bg-white p-8 sm:p-10 rounded-3xl border border-stone-200 shadow-xs space-y-8 text-stone-700 text-sm sm:text-base leading-relaxed">
        <section className="space-y-3">
          <h2 className="font-serif text-xl font-bold text-emerald-950">1. Our Core Privacy Philosophy</h2>
          <p>
            {BRAND_NAME} treats matrimonial profiling with the utmost sanctity. Unlike standard social networks, our architecture is strictly <strong>private-by-default</strong>. We never sell personal records, monetize phone numbers, or expose family information to unauthenticated web scrapers or search engines.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-xl font-bold text-emerald-950">2. Information We Collect</h2>
          <ul className="list-disc pl-5 space-y-2 text-stone-600">
            <li><strong>Authentication Data:</strong> Full name, verified email address, phone number, and cryptographic password hashes. Plaintext passwords are never stored.</li>
            <li><strong>Matrimonial Attributes:</strong> Age, Kashmiri district, cultural lineage, education, profession, income brackets, and family structure.</li>
            <li><strong>Uploaded Photographs:</strong> Headshots and portraits stored securely with access controls.</li>
            <li><strong>Activity Metrics:</strong> Interaction history (sent interests, mutual matches, messages) solely for providing matchmaking functionality.</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-xl font-bold text-emerald-950">3. Granular Privacy Controls</h2>
          <p>
            Each registered member maintains explicit sovereignty over their data:
          </p>
          <ul className="list-disc pl-5 space-y-2 text-stone-600">
            <li><strong>Photo Shielding:</strong> You can choose whether photos are visible to all authenticated members or restricted exclusively to mutual matches.</li>
            <li><strong>Contact Shielding:</strong> Mobile numbers and direct family email addresses are kept hidden until two profiles mutually accept an interest.</li>
            <li><strong>Income Privacy:</strong> Financial compensation ranges can be toggled to private at any time.</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-xl font-bold text-emerald-950">4. Data Deletion & Right to Forget</h2>
          <p>
            You have the right to deactivate your account or request permanent deletion of your profile at any time through your account settings or by emailing <code className="text-emerald-900 bg-emerald-50 px-2 py-0.5 rounded">{BRAND_SUPPORT_EMAIL}</code>. Deletion cascades through all photos, preferences, and personal identifiers.
          </p>
        </section>
      </div>
    </div>
  );
}
