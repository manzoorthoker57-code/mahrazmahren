import Link from "next/link";
import { ArrowLeft, Coins, FileImage, History, Receipt } from "lucide-react";
import {
  PackagePaymentCheckout,
  type PackagePurchasePaymentSummary,
} from "@frontend/components/payments/PackagePaymentCheckout";
import {
  PACKAGE_PURCHASE_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
} from "@frontend/lib/payment-config";

interface CreditsViewProps {
  user: {
    id: string;
    fullName: string;
    email: string;
  };
  creditSummary: {
    availableCredits: number;
    totalCreditsPurchased: number;
    profilesUnlockedCount: number;
  };
  selectedPackageSlug: string | null;
  resubmitPayment: PackagePurchasePaymentSummary | null;
  payments: PackagePurchasePaymentSummary[];
  ledgerEntries: Array<{
    id: string;
    entryType: string;
    delta: number;
    balanceAfter: number;
    description: string;
    createdAt: string | Date;
  }>;
}

export function CreditsView({
  creditSummary,
  selectedPackageSlug,
  resubmitPayment,
  payments,
  ledgerEntries,
}: CreditsViewProps) {
  return (
    <div className="py-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-950 hover:text-amber-700 transition-colors mb-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Link>
          <h1 className="font-serif text-3xl font-bold text-emerald-950">
            Profile Access Credits &amp; Packages
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Purchase permanent profile unlock credits via PhonePe QR or Bank Transfer.
          </p>
        </div>

        <div className="bg-emerald-950 text-white px-6 py-4 rounded-2xl border border-amber-400/40 shadow-md flex items-center gap-4">
          <Coins className="w-7 h-7 text-amber-300" />
          <div>
            <p className="text-[11px] uppercase tracking-wider text-amber-200 font-semibold">
              {`Available Credits: ${creditSummary.availableCredits} / ${creditSummary.totalCreditsPurchased}`}
            </p>
            <p className="text-sm font-bold text-white mt-0.5">
              {creditSummary.profilesUnlockedCount} Profile
              {creditSummary.profilesUnlockedCount === 1 ? "" : "s"} Unlocked
            </p>
          </div>
        </div>
      </div>

      <PackagePaymentCheckout
        isAuthenticated={true}
        initialPackageSlug={selectedPackageSlug}
        resubmitPayment={resubmitPayment}
        latestPayment={payments[0] || null}
        redirectAfterLoginPath="/dashboard/credits"
      />

      {/* Payment History & Credit Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl p-6 border border-stone-200 shadow-xs space-y-4">
          <h2 className="font-serif text-xl font-bold text-emerald-950 flex items-center gap-2">
            <Receipt className="w-5 h-5 text-amber-700" />
            Payment History ({payments.length})
          </h2>

          {payments.length === 0 ? (
            <p className="text-xs text-stone-500 py-6 text-center">
              No package payments submitted yet.
            </p>
          ) : (
            <div className="space-y-3">
              {payments.map((p) => (
                <div
                  key={p.id}
                  className="p-4 rounded-2xl bg-[#FDFBF7] border border-stone-200 space-y-2 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong className="text-sm text-emerald-950">
                      {p.packageName} &middot; ₹{p.amount} ({p.creditsRequested} Credits)
                    </strong>
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-bold ${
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
                  <p className="text-stone-600">
                    {PAYMENT_METHOD_LABELS[p.paymentMethod]} to{" "}
                    <strong>{p.recipientName}</strong> &middot; UTR:{" "}
                    <span className="font-mono font-bold">{p.transactionReference}</span>
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-500">
                    <span>{new Date(p.createdAt).toLocaleString()}</span>
                    <div className="flex items-center gap-3">
                      <a
                        href={p.screenshotUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-emerald-900 hover:underline"
                      >
                        <FileImage className="w-3.5 h-3.5" /> Screenshot
                      </a>
                      {p.status === "REJECTED" && (
                        <Link
                          href={`/dashboard/credits?resubmit=${p.id}`}
                          className="font-bold text-red-700 hover:underline"
                        >
                          Resubmit Payment →
                        </Link>
                      )}
                    </div>
                  </div>
                  {p.rejectionReason && (
                    <p className="text-red-700 font-medium">
                      Reason: {p.rejectionReason}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-3xl p-6 border border-stone-200 shadow-xs space-y-4">
          <h2 className="font-serif text-xl font-bold text-emerald-950 flex items-center gap-2">
            <History className="w-5 h-5 text-amber-700" />
            Credit Ledger
          </h2>

          {ledgerEntries.length === 0 ? (
            <p className="text-xs text-stone-500 py-6 text-center">
              Credit additions and profile unlock transactions appear here.
            </p>
          ) : (
            <div className="space-y-2.5">
              {ledgerEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="p-3.5 rounded-2xl bg-[#FDFBF7] border border-stone-200 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-emerald-950">{entry.description}</p>
                      {entry.entryType === "ADMIN_FREE_CREDIT" ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-100 text-amber-950 border border-amber-300">
                          Free Credit
                        </span>
                      ) : entry.entryType === "PURCHASE_CREDIT" ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-sky-50 text-sky-900 border border-sky-200">
                          Purchased
                        </span>
                      ) : null}
                    </div>
                    <p className="text-[11px] text-stone-500">
                      {new Date(entry.createdAt).toLocaleString()} &middot; Balance after:{" "}
                      {entry.balanceAfter}
                    </p>
                  </div>
                  <span
                    className={`font-mono font-bold text-sm ${
                      entry.delta >= 0 ? "text-emerald-700" : "text-amber-800"
                    }`}
                  >
                    {entry.delta >= 0 ? `+${entry.delta}` : entry.delta}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
