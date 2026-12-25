"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileImage,
  IndianRupee,
  Lock,
  MapPin,
  ShieldCheck,
  Upload,
  UserCheck,
  XCircle,
} from "lucide-react";
import { apiClient } from "@frontend/lib/api-client";
import {
  ALLOWED_PAYMENT_SCREENSHOT_MIMES,
  MAX_PAYMENT_SCREENSHOT_BYTES,
  PROFILE_UNLOCK_FEE_INR,
  UNLOCK_BANK_DETAILS,
  UNLOCK_PAYMENT_STATUS_LABELS,
} from "@frontend/lib/payment-config";

export interface ProfileUnlockPaymentSummary {
  id: string;
  amount: number;
  currency: string;
  transactionReference: string;
  screenshotMimeType: string;
  screenshotFileName: string | null;
  screenshotUrl: string;
  status: "PENDING_VERIFICATION" | "APPROVED" | "REJECTED";
  rejectionReason: string | null;
  reviewedAt: string | Date | null;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface ProfileUnlockScreenProps {
  basicProfile: {
    id: string;
    userId: string;
    fullName: string;
    district: string;
  };
  isAuthenticated: boolean;
  initialPayment: ProfileUnlockPaymentSummary | null;
}

export function ProfileUnlockScreen({
  basicProfile,
  isAuthenticated,
  initialPayment,
}: ProfileUnlockScreenProps) {
  const router = useRouter();
  const [payment, setPayment] = useState<ProfileUnlockPaymentSummary | null>(
    initialPayment
  );
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [utr, setUtr] = useState("");
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleCopy = async (fieldKey: string, value: string) => {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(value);
      }
      setCopiedField(fieldKey);
      setTimeout(() => {
        setCopiedField((prev) => (prev === fieldKey ? null : prev));
      }, 2000);
    } catch {
      setCopiedField(fieldKey);
      setTimeout(() => {
        setCopiedField((prev) => (prev === fieldKey ? null : prev));
      }, 2000);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMessage(null);
    const file = e.target.files?.[0] || null;
    if (!file) {
      setScreenshotFile(null);
      return;
    }

    if (
      !ALLOWED_PAYMENT_SCREENSHOT_MIMES.includes(
        file.type as (typeof ALLOWED_PAYMENT_SCREENSHOT_MIMES)[number]
      )
    ) {
      setErrorMessage("Please upload a PNG, JPEG, or WebP payment screenshot.");
      e.target.value = "";
      setScreenshotFile(null);
      return;
    }

    if (file.size > MAX_PAYMENT_SCREENSHOT_BYTES) {
      setErrorMessage("Payment screenshot must be 2 MB or smaller.");
      e.target.value = "";
      setScreenshotFile(null);
      return;
    }

    setScreenshotFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedUtr = utr.trim();
    if (trimmedUtr.length < 6) {
      setErrorMessage("Please enter a valid Transaction Reference / UTR Number (at least 6 characters).");
      return;
    }

    if (!screenshotFile) {
      setErrorMessage("Please attach your ₹190 payment screenshot before submitting.");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("targetProfileId", basicProfile.id);
      formData.append("amount", String(PROFILE_UNLOCK_FEE_INR));
      formData.append("transactionReference", trimmedUtr);
      formData.append("screenshot", screenshotFile);

      const res = await apiClient.post<{
        success: boolean;
        message?: string;
        payment: ProfileUnlockPaymentSummary;
      }>("/api/payments/profile-unlock", formData);

      if (res.ok && res.data?.payment) {
        setPayment(res.data.payment);
        setUtr("");
        setScreenshotFile(null);
        router.refresh();
      } else {
        setErrorMessage(
          res.error || "Unable to submit payment verification details. Please check your entries."
        );
      }
    } catch {
      setErrorMessage("Network error while uploading payment proof. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const isPending = payment?.status === "PENDING_VERIFICATION";
  const isRejected = payment?.status === "REJECTED";
  const canSubmitForm = isAuthenticated && (!payment || isRejected);

  return (
    <div className="min-h-screen bg-[#FDFBF7] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <Link
          href="/discover"
          className="inline-flex items-center gap-2 text-sm text-emerald-800 hover:text-amber-700 font-semibold mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Find Your Matches
        </Link>

        {/* Locked Profile Summary Header (Name + District Only) */}
        <div className="bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-emerald-800 mb-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-6 opacity-10 pointer-events-none">
            <Lock className="w-32 h-32 text-amber-300" />
          </div>

          <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/30 text-xs font-bold uppercase tracking-wider mb-3">
                <Lock className="w-3.5 h-3.5" />
                Unlock Full Profile – ₹{PROFILE_UNLOCK_FEE_INR}
              </span>
              <h1 className="text-3xl sm:text-4xl font-serif font-bold text-white">
                {basicProfile.fullName}
              </h1>
              <p className="mt-2 inline-flex items-center gap-1.5 text-emerald-100 text-sm font-medium">
                <MapPin className="w-4 h-4 text-amber-400" />
                District: <span className="font-semibold text-white">{basicProfile.district}</span>
              </p>
              <p className="mt-3 text-xs sm:text-sm text-emerald-100/90 max-w-xl leading-relaxed">
                Complete matrimonial information — including profile photograph, age, education,
                profession, family background, personal description, and verified contact details —
                becomes available only after payment approval by our administration team.
              </p>
            </div>

            <div className="flex-shrink-0 bg-white/10 backdrop-blur-sm border border-amber-400/40 rounded-2xl px-6 py-4 text-center">
              <p className="text-[11px] uppercase tracking-wider text-amber-200 font-semibold">
                Full Profile Access Fee
              </p>
              <p className="text-3xl font-serif font-bold text-amber-300 mt-1 flex items-center justify-center gap-0.5">
                <IndianRupee className="w-6 h-6" />
                {PROFILE_UNLOCK_FEE_INR}
              </p>
              <p className="text-[11px] text-emerald-100/80 mt-0.5">
                One-time fee for this profile
              </p>
            </div>
          </div>
        </div>

        {/* Current Payment Verification Status Banner */}
        {payment && (
          <div
            className={`rounded-2xl p-6 mb-8 border shadow-sm ${
              isPending
                ? "bg-amber-50 border-amber-200"
                : isRejected
                  ? "bg-red-50 border-red-200"
                  : "bg-emerald-50 border-emerald-200"
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                {isPending ? (
                  <Clock className="w-6 h-6 text-amber-700 flex-shrink-0 mt-0.5" />
                ) : isRejected ? (
                  <XCircle className="w-6 h-6 text-red-700 flex-shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="w-6 h-6 text-emerald-700 flex-shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-emerald-950">
                      Payment Status: {UNLOCK_PAYMENT_STATUS_LABELS[payment.status]}
                    </h2>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        isPending
                          ? "bg-amber-200/80 text-amber-900"
                          : isRejected
                            ? "bg-red-200/80 text-red-900"
                            : "bg-emerald-200/80 text-emerald-900"
                      }`}
                    >
                      {UNLOCK_PAYMENT_STATUS_LABELS[payment.status]}
                    </span>
                  </div>

                  <p className="text-sm text-stone-700 mt-1.5">
                    UTR / Transaction Reference:{" "}
                    <span className="font-mono font-bold text-emerald-950">
                      {payment.transactionReference}
                    </span>{" "}
                    &middot; Amount: <strong>₹{payment.amount}</strong>
                  </p>

                  {isPending && (
                    <p className="text-xs sm:text-sm text-amber-900 mt-2 leading-relaxed">
                      Our verification team is reviewing your bank transfer and screenshot. Full
                      profile details will automatically unlock here once an admin approves your
                      payment.
                    </p>
                  )}

                  {isRejected && (
                    <div className="mt-2 space-y-1">
                      <p className="text-xs sm:text-sm text-red-800 font-semibold">
                        Rejection Reason: {payment.rejectionReason || "Payment details could not be verified."}
                      </p>
                      <p className="text-xs text-red-700">
                        Please submit corrected transaction details and a clear payment screenshot below.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {payment.screenshotUrl && (
                <a
                  href={payment.screenshotUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-stone-200 text-xs font-semibold text-emerald-900 hover:bg-stone-50 transition-colors flex-shrink-0"
                >
                  <FileImage className="w-4 h-4 text-amber-700" />
                  View Submitted Receipt
                </a>
              )}
            </div>
          </div>
        )}

        {/* Two-column Bank Transfer Instructions + Verification Proof Submission */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Bank Details Card */}
          <div className="lg:col-span-6 bg-white rounded-3xl p-6 sm:p-7 border border-amber-200/80 shadow-md">
            <div className="flex items-center gap-3 pb-4 border-b border-stone-100">
              <div className="w-10 h-10 rounded-xl bg-emerald-900 text-amber-300 flex items-center justify-center">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-serif font-bold text-emerald-950">
                  Official Bank Transfer Details
                </h2>
                <p className="text-xs text-stone-500">
                  Manual NEFT / IMPS / UPI Bank Account Transfer
                </p>
              </div>
            </div>

            <div className="mt-5 p-4 rounded-2xl bg-amber-50/90 border border-amber-200 text-sm text-emerald-950 leading-relaxed">
              {UNLOCK_BANK_DETAILS.instruction}
            </div>

            <dl className="mt-5 space-y-3.5 text-sm">
              <div className="p-3.5 rounded-2xl bg-[#FDFBF7] border border-stone-200">
                <dt className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                  Bank Name
                </dt>
                <dd className="font-bold text-emerald-950 mt-0.5">
                  {UNLOCK_BANK_DETAILS.bankName}
                </dd>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#FDFBF7] border border-stone-200 flex items-center justify-between gap-3">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                    Account Holder Name
                  </dt>
                  <dd className="font-bold text-emerald-950 mt-0.5">
                    {UNLOCK_BANK_DETAILS.accountHolderName}
                  </dd>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy("holder", UNLOCK_BANK_DETAILS.accountHolderName)
                  }
                  aria-label="Copy Account Holder Name"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-stone-300 text-xs font-semibold text-emerald-900 hover:border-emerald-700 hover:bg-emerald-50 transition-colors flex-shrink-0 cursor-pointer"
                >
                  {copiedField === "holder" ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy Holder Name
                    </>
                  )}
                </button>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#FDFBF7] border border-stone-200 flex items-center justify-between gap-3">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                    Account Number
                  </dt>
                  <dd className="font-mono font-bold text-base text-emerald-950 mt-0.5 tracking-wide">
                    {UNLOCK_BANK_DETAILS.accountNumber}
                  </dd>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy("account", UNLOCK_BANK_DETAILS.accountNumber)
                  }
                  aria-label="Copy Account Number"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-stone-300 text-xs font-semibold text-emerald-900 hover:border-emerald-700 hover:bg-emerald-50 transition-colors flex-shrink-0 cursor-pointer"
                >
                  {copiedField === "account" ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy Account Number
                    </>
                  )}
                </button>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#FDFBF7] border border-stone-200 flex items-center justify-between gap-3">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                    IFSC Code
                  </dt>
                  <dd className="font-mono font-bold text-base text-emerald-950 mt-0.5 tracking-wide">
                    {UNLOCK_BANK_DETAILS.ifscCode}
                  </dd>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy("ifsc", UNLOCK_BANK_DETAILS.ifscCode)}
                  aria-label="Copy IFSC Code"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-stone-300 text-xs font-semibold text-emerald-900 hover:border-emerald-700 hover:bg-emerald-50 transition-colors flex-shrink-0 cursor-pointer"
                >
                  {copiedField === "ifsc" ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy IFSC Code
                    </>
                  )}
                </button>
              </div>

              <div className="p-3.5 rounded-2xl bg-emerald-950 text-white flex items-center justify-between">
                <dt className="text-xs font-semibold uppercase tracking-wide text-amber-200">
                  Payable Amount
                </dt>
                <dd className="text-lg font-serif font-bold text-amber-300">
                  ₹{UNLOCK_BANK_DETAILS.amountInr}
                </dd>
              </div>
            </dl>
          </div>

          {/* Right: Proof Submission Form / Sign In Gate */}
          <div className="lg:col-span-6 bg-white rounded-3xl p-6 sm:p-7 border border-stone-200 shadow-md">
            <div className="flex items-center gap-3 pb-4 border-b border-stone-100">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-serif font-bold text-emerald-950">
                  Submit Payment Proof
                </h2>
                <p className="text-xs text-stone-500">
                  Admin verification unlocks this profile permanently for you
                </p>
              </div>
            </div>

            {!isAuthenticated ? (
              <div className="mt-6 space-y-4">
                <p className="text-sm text-stone-600 leading-relaxed">
                  Please sign in or register an account to submit your ₹{PROFILE_UNLOCK_FEE_INR}{" "}
                  transaction reference and screenshot so we can link full profile access to your
                  account once approved.
                </p>
                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <Link
                    href={`/login?next=${encodeURIComponent(`/profiles/${basicProfile.id}`)}`}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-900 hover:bg-emerald-950 text-white font-semibold text-sm transition-colors"
                  >
                    <UserCheck className="w-4 h-4" />
                    Sign In to Submit Payment
                  </Link>
                  <Link
                    href="/register"
                    className="flex-1 inline-flex items-center justify-center px-5 py-3 rounded-xl border border-amber-500 text-emerald-950 hover:bg-amber-50 font-semibold text-sm transition-colors"
                  >
                    Register for Free
                  </Link>
                </div>
              </div>
            ) : isPending ? (
              <div className="mt-6 p-5 rounded-2xl bg-amber-50 border border-amber-200 text-sm text-amber-950 space-y-2">
                <p className="font-bold flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-700" />
                  Verification in Progress
                </p>
                <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">
                  Your payment submission (Ref:{" "}
                  <span className="font-mono font-bold">{payment.transactionReference}</span>) is
                  currently awaiting admin approval. Duplicate submissions are disabled while review
                  is pending.
                </p>
              </div>
            ) : canSubmitForm ? (
              <form onSubmit={handleSubmit} className="mt-5 space-y-5">
                {errorMessage && (
                  <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-800 font-medium">
                    {errorMessage}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="unlock-utr"
                    className="block text-xs font-bold uppercase tracking-wider text-emerald-950 mb-1.5"
                  >
                    Transaction Reference / UTR Number *
                  </label>
                  <input
                    id="unlock-utr"
                    name="transactionReference"
                    type="text"
                    required
                    minLength={6}
                    maxLength={40}
                    value={utr}
                    onChange={(e) => setUtr(e.target.value)}
                    placeholder="e.g. UTR429810457219"
                    className="w-full px-4 py-3 rounded-xl border border-stone-300 bg-[#FDFBF7] text-sm font-mono text-emerald-950 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:border-transparent"
                  />
                  <p className="text-[11px] text-stone-500 mt-1">
                    Enter the exact UTR / IMPS / NEFT reference from your J&K Bank or UPI receipt.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="unlock-screenshot"
                    className="block text-xs font-bold uppercase tracking-wider text-emerald-950 mb-1.5"
                  >
                    Upload Payment Screenshot *
                  </label>
                  <label
                    htmlFor="unlock-screenshot"
                    className="flex flex-col items-center justify-center w-full px-4 py-6 rounded-2xl border-2 border-dashed border-stone-300 hover:border-emerald-700 bg-[#FDFBF7] cursor-pointer transition-colors text-center"
                  >
                    <Upload className="w-6 h-6 text-emerald-800 mb-2" />
                    <span className="text-sm font-semibold text-emerald-950">
                      {screenshotFile
                        ? screenshotFile.name
                        : "Click to upload payment screenshot"}
                    </span>
                    <span className="text-[11px] text-stone-500 mt-1">
                      PNG, JPEG, or WebP image (maximum 2 MB)
                    </span>
                    <input
                      id="unlock-screenshot"
                      name="screenshot"
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>
                </div>

                <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 text-xs text-stone-600 leading-relaxed">
                  Full matrimonial information becomes available only after an administrator verifies
                  your ₹{PROFILE_UNLOCK_FEE_INR} bank transfer and approves the payment.
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 px-6 rounded-xl bg-emerald-900 hover:bg-emerald-950 disabled:opacity-60 text-white font-bold text-sm shadow-sm transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4 text-amber-300" />
                  {submitting
                    ? "Submitting Verification Details..."
                    : isRejected
                      ? "Resubmit Payment for Verification"
                      : "Submit Payment for Verification"}
                </button>
              </form>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
