import { CreditCard, AlertCircle } from "lucide-react";
import { BRAND_NAME, BRAND_SUPPORT_EMAIL } from "@frontend/lib/brand";

export function RefundPolicyView() {
  return (
    <div className="py-16 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
      <div className="border-b border-stone-200 pb-6 space-y-3">
        <span className="text-xs font-bold uppercase tracking-widest text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full">
          Financial Governance
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-emerald-950">
          Refund & Cancellation Policy
        </h1>
        <p className="text-stone-600 text-sm">Effective: October 2026</p>
      </div>

      <div className="bg-white p-8 sm:p-10 rounded-3xl border border-stone-200 shadow-xs space-y-8 text-stone-700 text-sm sm:text-base leading-relaxed">
        <section className="space-y-3">
          <h2 className="font-serif text-xl font-bold text-emerald-950">1. Digital Matchmaking Services</h2>
          <p>
            Paid memberships grant immediate access to digital features, including direct contact details of accepted connections, priority profile spotlight, and advanced search filters. Because digital service delivery commences instantly upon subscription activation, subscription fees are generally non-refundable once utilized.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-xl font-bold text-emerald-950">2. Duplicate or Erroneous Transactions</h2>
          <p>
            In the event of duplicate billing or technical payment discrepancies, please contact our billing desk at <code className="text-emerald-900 bg-emerald-50 px-2 py-0.5 rounded">{BRAND_SUPPORT_EMAIL}</code> within 7 days of the charge with your transaction ID. Verified duplicates will be refunded in full via the original payment method within 5–7 business days.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-xl font-bold text-emerald-950">3. Termination for Policy Violations</h2>
          <p>
            No refunds are provided if an account is suspended or terminated due to violations of our Terms of Service, falsification of identity, or community misconduct.
          </p>
        </section>
      </div>
    </div>
  );
}
