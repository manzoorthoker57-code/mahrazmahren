"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileImage,
  QrCode,
  ShieldCheck,
  Sparkles,
  Upload,
  UserCheck,
  XCircle,
} from "lucide-react";
import { apiClient } from "@frontend/lib/api-client";
import {
  ALLOWED_PAYMENT_SCREENSHOT_MIMES,
  BANK_TRANSFER_DETAILS,
  MAX_PAYMENT_SCREENSHOT_BYTES,
  PACKAGE_PURCHASE_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PHONEPE_QR_DETAILS,
  PROFILE_ACCESS_PACKAGES,
  getAuthoritativeRecipientForMethod,
  type PackagePurchaseStatusValue,
  type PaymentMethodValue,
  type ProfileAccessPackage,
} from "@frontend/lib/payment-config";

export interface PackagePurchasePaymentSummary {
  id: string;
  packageSlug: string;
  packageName: string;
  amount: number;
  currency: string;
  creditsRequested: number;
  paymentMethod: PaymentMethodValue;
  recipientName: string;
  bankName?: string | null;
  accountNumber?: string | null;
  ifscCode?: string | null;
  transactionReference: string;
  screenshotMimeType: string;
  screenshotFileName: string | null;
  screenshotUrl: string;
  status: PackagePurchaseStatusValue;
  creditsAllocated?: boolean;
  rejectionReason: string | null;
  reviewedAt: string | Date | null;
  createdAt: string | Date;
}

interface PackagePaymentCheckoutProps {
  isAuthenticated: boolean;
  targetProfileId?: string;
  initialPackageSlug?: string | null;
  resubmitPayment?: PackagePurchasePaymentSummary | null;
  latestPayment?: PackagePurchasePaymentSummary | null;
  redirectAfterLoginPath: string;
}

export function PackagePaymentCheckout({
  isAuthenticated,
  targetProfileId,
  initialPackageSlug,
  resubmitPayment = null,
  latestPayment = null,
  redirectAfterLoginPath,
}: PackagePaymentCheckoutProps) {
  const router = useRouter();
  const defaultSlug =
    resubmitPayment?.packageSlug ||
    PROFILE_ACCESS_PACKAGES.find((p) => p.slug === initialPackageSlug)?.slug ||
    "starter-package";

  const [selectedSlug, setSelectedSlug] = useState<ProfileAccessPackage["slug"]>(
    defaultSlug as ProfileAccessPackage["slug"]
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodValue>(
    resubmitPayment?.paymentMethod || "PHONEPE_QR"
  );
  const [confirmMethod, setConfirmMethod] = useState(false);
  const [utr, setUtr] = useState("");
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedPayment, setSubmittedPayment] =
    useState<PackagePurchasePaymentSummary | null>(latestPayment);

  const selectedPackage =
    PROFILE_ACCESS_PACKAGES.find((p) => p.slug === selectedSlug) ||
    PROFILE_ACCESS_PACKAGES[1];
  const recipientName = getAuthoritativeRecipientForMethod(paymentMethod);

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
    if (submitting) return;
    setErrorMessage(null);

    if (!confirmMethod) {
      setErrorMessage("Please confirm your selected payment method before submitting.");
      return;
    }

    const trimmedUtr = utr.trim();
    if (trimmedUtr.length < 6) {
      setErrorMessage(
        "Please enter a valid UTR / Transaction Reference Number (at least 6 characters)."
      );
      return;
    }

    if (!screenshotFile) {
      setErrorMessage("Please upload your payment screenshot before submitting.");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("packageSlug", selectedPackage.slug);
      formData.append("amount", String(selectedPackage.priceInr));
      formData.append("paymentMethod", paymentMethod);
      formData.append("confirmMethod", "true");
      formData.append("transactionReference", trimmedUtr);
      formData.append("screenshot", screenshotFile);
      if (targetProfileId) {
        formData.append("targetProfileId", targetProfileId);
      }
      if (resubmitPayment?.id) {
        formData.append("resubmitPaymentId", resubmitPayment.id);
      }

      const res = await apiClient.post<{
        success: boolean;
        payment: PackagePurchasePaymentSummary;
      }>("/api/payments/package-purchase", formData);

      if (res.ok && res.data?.payment) {
        setSubmittedPayment(res.data.payment);
        setUtr("");
        setScreenshotFile(null);
        setConfirmMethod(false);
        router.refresh();
      } else {
        setErrorMessage(
          res.error || "Unable to submit payment for verification. Please check your entries."
        );
      }
    } catch {
      setErrorMessage("Network error while submitting payment details. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Recent Submission Status Banner */}
      {submittedPayment && (
        <div
          className={`rounded-2xl p-5 sm:p-6 border shadow-xs ${
            submittedPayment.status === "PENDING_VERIFICATION"
              ? "bg-amber-50 border-amber-200"
              : submittedPayment.status === "REJECTED"
                ? "bg-red-50 border-red-200"
                : "bg-emerald-50 border-emerald-200"
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              {submittedPayment.status === "PENDING_VERIFICATION" ? (
                <Clock className="w-6 h-6 text-amber-700 flex-shrink-0 mt-0.5" />
              ) : submittedPayment.status === "REJECTED" ? (
                <XCircle className="w-6 h-6 text-red-700 flex-shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-6 h-6 text-emerald-700 flex-shrink-0 mt-0.5" />
              )}
              <div className="space-y-1 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-emerald-950">
                    Latest Purchase: {submittedPayment.packageName} (₹{submittedPayment.amount} •{" "}
                    {submittedPayment.creditsRequested} Profile Credit
                    {submittedPayment.creditsRequested === 1 ? "" : "s"})
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      submittedPayment.status === "PENDING_VERIFICATION"
                        ? "bg-amber-200/80 text-amber-950"
                        : submittedPayment.status === "REJECTED"
                          ? "bg-red-200/80 text-red-900"
                          : "bg-emerald-200/80 text-emerald-950"
                    }`}
                  >
                    {PACKAGE_PURCHASE_STATUS_LABELS[submittedPayment.status]}
                  </span>
                </div>
                <p className="text-xs text-stone-700">
                  Method:{" "}
                  <strong>{PAYMENT_METHOD_LABELS[submittedPayment.paymentMethod]}</strong> &middot;
                  Recipient: <strong>{submittedPayment.recipientName}</strong> &middot; UTR:{" "}
                  <span className="font-mono font-bold">
                    {submittedPayment.transactionReference}
                  </span>
                </p>
                {submittedPayment.status === "PENDING_VERIFICATION" && (
                  <p className="text-xs text-amber-900">
                    Credits are added automatically only after an administrator verifies and approves
                    your payment.
                  </p>
                )}
                {submittedPayment.status === "REJECTED" && (
                  <p className="text-xs text-red-800 font-semibold">
                    Rejection Reason:{" "}
                    {submittedPayment.rejectionReason || "Payment could not be verified."}{" "}
                    You may submit corrected transaction details below.
                  </p>
                )}
              </div>
            </div>

            {submittedPayment.screenshotUrl && (
              <a
                href={submittedPayment.screenshotUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-stone-200 text-xs font-semibold text-emerald-900 hover:bg-stone-50 flex-shrink-0"
              >
                <FileImage className="w-4 h-4 text-amber-700" />
                View Receipt
              </a>
            )}
          </div>
        </div>
      )}

      {/* STEP 1: Profile Access Packages */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-amber-800 bg-amber-100 px-3 py-1 rounded-full">
              Step 1 — Select Package
            </span>
            <h2 className="font-serif text-2xl font-bold text-emerald-950 mt-2">
              Profile Access Packages
            </h2>
          </div>
          <p className="text-xs text-stone-600">
            Credits never expire &middot; Unlock full matrimonial profiles anytime
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {PROFILE_ACCESS_PACKAGES.map((pkg) => {
            const isSelected = pkg.slug === selectedPackage.slug;
            return (
              <button
                key={pkg.slug}
                type="button"
                onClick={() => setSelectedSlug(pkg.slug)}
                className={`text-left rounded-3xl p-6 border transition-all relative flex flex-col justify-between cursor-pointer ${
                  isSelected
                    ? "bg-[#0A2A1E] text-white border-amber-400 ring-2 ring-amber-400 shadow-xl"
                    : "bg-white text-emerald-950 border-stone-200 hover:border-amber-400 shadow-xs"
                }`}
              >
                {pkg.badge && (
                  <span
                    className={`absolute -top-3 right-5 px-3 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider shadow-sm ${
                      pkg.badge === "POPULAR PLAN"
                        ? "bg-amber-400 text-emerald-950"
                        : "bg-emerald-700 text-amber-200 border border-amber-400/40"
                    }`}
                  >
                    {pkg.badge}
                  </span>
                )}

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3
                      className={`font-serif text-xl font-bold ${
                        isSelected ? "text-amber-100" : "text-emerald-950"
                      }`}
                    >
                      {pkg.name}
                    </h3>
                    {isSelected && (
                      <CheckCircle2 className="w-5 h-5 text-amber-400 flex-shrink-0" />
                    )}
                  </div>

                  <div className="mt-4">
                    <span className="font-serif text-2xl sm:text-3xl font-extrabold">
                      {`₹${pkg.priceInr} – ${pkg.credits} Profile${pkg.credits === 1 ? "" : "s"}`}
                    </span>
                  </div>

                  <p
                    className={`mt-1 text-xs font-bold ${
                      isSelected ? "text-amber-200" : "text-amber-800"
                    }`}
                  >
                    {pkg.costPerProfileLabel}
                  </p>
                  <p
                    className={`mt-3 text-xs leading-relaxed ${
                      isSelected ? "text-stone-200" : "text-stone-600"
                    }`}
                  >
                    {pkg.tagline}
                  </p>
                </div>

                <div
                  className={`mt-5 pt-3 border-t text-xs font-bold flex items-center gap-1.5 ${
                    isSelected
                      ? "border-emerald-800 text-amber-300"
                      : "border-stone-100 text-emerald-900"
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {isSelected ? "Selected Package" : "Select This Package"}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* STEP 2 & 3: Payment Method Selection + Submission */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Separated Payment Options (Option A: PhonePe QR | Option B: Bank Transfer) */}
        <div className="lg:col-span-6 bg-white rounded-3xl p-6 sm:p-7 border border-amber-200/80 shadow-md space-y-5">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-amber-800 bg-amber-100 px-3 py-1 rounded-full">
              Step 2 — Payment Method
            </span>
            <h3 className="font-serif text-xl font-bold text-emerald-950 mt-2">
              Choose Payment Option for {selectedPackage.name} (₹{selectedPackage.priceInr})
            </h3>
          </div>

          {/* Payment Method Selector Tabs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setPaymentMethod("PHONEPE_QR");
                setConfirmMethod(false);
              }}
              className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                paymentMethod === "PHONEPE_QR"
                  ? "bg-emerald-950 text-white border-amber-400 shadow-md"
                  : "bg-[#FDFBF7] text-emerald-950 border-stone-200 hover:border-emerald-700"
              }`}
            >
              <QrCode
                className={`w-5 h-5 flex-shrink-0 ${
                  paymentMethod === "PHONEPE_QR" ? "text-amber-300" : "text-emerald-800"
                }`}
              />
              <div>
                <p className="text-xs font-bold">Option A: PhonePe QR</p>
                <p
                  className={`text-[11px] ${
                    paymentMethod === "PHONEPE_QR" ? "text-amber-200" : "text-stone-500"
                  }`}
                >
                  To {PHONEPE_QR_DETAILS.recipientName}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setPaymentMethod("BANK_TRANSFER");
                setConfirmMethod(false);
              }}
              className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                paymentMethod === "BANK_TRANSFER"
                  ? "bg-emerald-950 text-white border-amber-400 shadow-md"
                  : "bg-[#FDFBF7] text-emerald-950 border-stone-200 hover:border-emerald-700"
              }`}
            >
              <Building2
                className={`w-5 h-5 flex-shrink-0 ${
                  paymentMethod === "BANK_TRANSFER" ? "text-amber-300" : "text-emerald-800"
                }`}
              />
              <div>
                <p className="text-xs font-bold">Option B: Bank Transfer</p>
                <p
                  className={`text-[11px] ${
                    paymentMethod === "BANK_TRANSFER" ? "text-amber-200" : "text-stone-500"
                  }`}
                >
                  To {BANK_TRANSFER_DETAILS.accountHolderName}
                </p>
              </div>
            </button>
          </div>

          {/* OPTION A: PHONEPE QR PAYMENT */}
          {paymentMethod === "PHONEPE_QR" ? (
            <div className="p-5 rounded-2xl bg-[#FDFBF7] border border-stone-200 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-200">
                <div>
                  <h4 className="font-serif text-lg font-bold text-emerald-950">
                    {PHONEPE_QR_DETAILS.heading}
                  </h4>
                  <p className="text-xs text-stone-600">
                    Recipient Name:{" "}
                    <strong className="text-emerald-950">
                      {PHONEPE_QR_DETAILS.recipientName}
                    </strong>
                  </p>
                </div>
                <span className="px-3.5 py-1.5 rounded-xl bg-emerald-950 text-amber-300 font-bold text-sm">
                  ₹{selectedPackage.priceInr}
                </span>
              </div>

              <div className="flex justify-center">
                <img
                  src={PHONEPE_QR_DETAILS.qrImagePath}
                  alt="PhonePe QR code for IRFAN YOUSOUF"
                  className="w-full max-w-[300px] sm:max-w-[340px] h-auto mx-auto rounded-2xl border border-stone-200 bg-white p-2 shadow-sm object-contain"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-emerald-950 leading-relaxed text-center">
                {PHONEPE_QR_DETAILS.instruction}
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs pt-1">
                <div className="p-3 rounded-xl bg-white border border-stone-200">
                  <span className="text-stone-500 block">Payment Method</span>
                  <strong className="text-emerald-950">
                    {PHONEPE_QR_DETAILS.paymentMethodLabel}
                  </strong>
                </div>
                <div className="p-3 rounded-xl bg-white border border-stone-200">
                  <span className="text-stone-500 block">Recipient Name</span>
                  <strong className="text-emerald-950">
                    {PHONEPE_QR_DETAILS.recipientName}
                  </strong>
                </div>
              </div>
            </div>
          ) : (
            /* OPTION B: BANK TRANSFER */
            <div className="p-5 rounded-2xl bg-[#FDFBF7] border border-stone-200 space-y-3.5 text-sm">
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-emerald-950">
                {BANK_TRANSFER_DETAILS.instruction}
              </div>

              <div className="p-3.5 rounded-xl bg-white border border-stone-200">
                <span className="text-xs font-semibold uppercase tracking-wide text-stone-500 block">
                  Bank
                </span>
                <span className="font-bold text-emerald-950">
                  {BANK_TRANSFER_DETAILS.bankName}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-white border border-stone-200 flex items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wide text-stone-500 block">
                    Account Holder
                  </span>
                  <span className="font-bold text-emerald-950">
                    {BANK_TRANSFER_DETAILS.accountHolderName}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy("holder", BANK_TRANSFER_DETAILS.accountHolderName)
                  }
                  aria-label="Copy Account Holder Name"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-50 border border-stone-300 text-xs font-semibold text-emerald-900 hover:bg-emerald-50 cursor-pointer flex-shrink-0"
                >
                  {copiedField === "holder" ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Copy Account Holder Name
                    </>
                  )}
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-white border border-stone-200 flex items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wide text-stone-500 block">
                    Account Number
                  </span>
                  <span className="font-mono font-bold text-base text-emerald-950">
                    {BANK_TRANSFER_DETAILS.accountNumber}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy("account", BANK_TRANSFER_DETAILS.accountNumber)
                  }
                  aria-label="Copy Account Number"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-50 border border-stone-300 text-xs font-semibold text-emerald-900 hover:bg-emerald-50 cursor-pointer flex-shrink-0"
                >
                  {copiedField === "account" ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Copy Account Number
                    </>
                  )}
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-white border border-stone-200 flex items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wide text-stone-500 block">
                    IFSC Code
                  </span>
                  <span className="font-mono font-bold text-base text-emerald-950">
                    {BANK_TRANSFER_DETAILS.ifscCode}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy("ifsc", BANK_TRANSFER_DETAILS.ifscCode)}
                  aria-label="Copy IFSC Code"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-50 border border-stone-300 text-xs font-semibold text-emerald-900 hover:bg-emerald-50 cursor-pointer flex-shrink-0"
                >
                  {copiedField === "ifsc" ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Copy IFSC Code
                    </>
                  )}
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-950 text-white flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-amber-200">
                  Exact Amount to Transfer
                </span>
                <span className="text-lg font-serif font-bold text-amber-300">
                  ₹{selectedPackage.priceInr}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Right: Payment Summary + UTR & Screenshot Submission */}
        <div className="lg:col-span-6 bg-white rounded-3xl p-6 sm:p-7 border border-stone-200 shadow-md space-y-5">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-amber-800 bg-amber-100 px-3 py-1 rounded-full">
              Step 3 — Submit Payment Proof
            </span>
            <h3 className="font-serif text-xl font-bold text-emerald-950 mt-2">
              {resubmitPayment ? "Resubmit Payment Details" : "Submit Payment for Verification"}
            </h3>
          </div>

          {/* Live Checkout Summary */}
          <dl className="p-4 rounded-2xl bg-[#FDFBF7] border border-stone-200 grid grid-cols-2 gap-3 text-xs">
            <div>
              <dt className="text-stone-500">Selected Package</dt>
              <dd className="font-bold text-emerald-950">{selectedPackage.name}</dd>
            </div>
            <div>
              <dt className="text-stone-500">Amount Paid</dt>
              <dd className="font-bold text-emerald-950">₹{selectedPackage.priceInr}</dd>
            </div>
            <div>
              <dt className="text-stone-500">Profile Credits</dt>
              <dd className="font-bold text-emerald-950">
                {selectedPackage.credits} Profile{selectedPackage.credits === 1 ? "" : "s"}
              </dd>
            </div>
            <div>
              <dt className="text-stone-500">Payment Method</dt>
              <dd className="font-bold text-emerald-950">
                {PAYMENT_METHOD_LABELS[paymentMethod]}
              </dd>
            </div>
            <div>
              <dt className="text-stone-500">Recipient Details</dt>
              <dd className="font-bold text-emerald-950">{recipientName}</dd>
            </div>
            <div>
              <dt className="text-stone-500">Payment Status</dt>
              <dd className="font-bold text-amber-800">Pending Verification</dd>
            </div>
          </dl>

          {!isAuthenticated ? (
            <div className="space-y-4 pt-2">
              <p className="text-sm text-stone-600 leading-relaxed">
                Sign in or create a free account to submit your UTR reference and payment
                screenshot so your {selectedPackage.credits} profile credit
                {selectedPackage.credits === 1 ? "" : "s"} can be credited after verification.
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                <Link
                  href={`/login?next=${encodeURIComponent(redirectAfterLoginPath)}`}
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
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMessage && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-800 font-medium">
                  {errorMessage}
                </div>
              )}

              <div>
                <label
                  htmlFor="checkout-utr"
                  className="block text-xs font-bold uppercase tracking-wider text-emerald-950 mb-1.5"
                >
                  UTR / Transaction Reference Number *
                </label>
                <input
                  id="checkout-utr"
                  name="transactionReference"
                  type="text"
                  required
                  minLength={6}
                  maxLength={40}
                  value={utr}
                  onChange={(e) => setUtr(e.target.value)}
                  placeholder="e.g. UTR429810457219"
                  className="w-full px-4 py-3 rounded-xl border border-stone-300 bg-[#FDFBF7] text-sm font-mono text-emerald-950 focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>

              <div>
                <label
                  htmlFor="checkout-screenshot"
                  className="block text-xs font-bold uppercase tracking-wider text-emerald-950 mb-1.5"
                >
                  Upload Payment Screenshot *
                </label>
                <label
                  htmlFor="checkout-screenshot"
                  className="flex flex-col items-center justify-center w-full px-4 py-5 rounded-2xl border-2 border-dashed border-stone-300 hover:border-emerald-700 bg-[#FDFBF7] cursor-pointer transition-colors text-center"
                >
                  <Upload className="w-6 h-6 text-emerald-800 mb-1.5" />
                  <span className="text-sm font-semibold text-emerald-950">
                    {screenshotFile
                      ? screenshotFile.name
                      : "Click to upload payment screenshot"}
                  </span>
                  <span className="text-[11px] text-stone-500 mt-1">
                    PNG, JPEG, or WebP image (maximum 2 MB)
                  </span>
                  <input
                    id="checkout-screenshot"
                    name="screenshot"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
              </div>

              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-stone-50 border border-stone-200 cursor-pointer text-xs text-stone-700">
                <input
                  type="checkbox"
                  name="confirmMethod"
                  required
                  checked={confirmMethod}
                  onChange={(e) => setConfirmMethod(e.target.checked)}
                  className="mt-0.5 accent-emerald-800 rounded"
                />
                <span>
                  I confirm I transferred <strong>₹{selectedPackage.priceInr}</strong> using{" "}
                  <strong>{PAYMENT_METHOD_LABELS[paymentMethod]}</strong> to recipient{" "}
                  <strong>{recipientName}</strong>.
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 px-6 rounded-xl bg-emerald-900 hover:bg-emerald-950 disabled:opacity-60 text-white font-bold text-sm shadow-sm transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4 text-amber-300" />
                {submitting
                  ? "Submitting Payment for Verification..."
                  : "Submit Payment for Verification"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
