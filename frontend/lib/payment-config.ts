export const PROFILE_ACCESS_CURRENCY = "INR";

export interface ProfileAccessPackage {
  slug: "single-profile" | "starter-package" | "premium-package";
  name: string;
  priceInr: number;
  credits: number;
  costPerProfileLabel: string;
  badge: "POPULAR PLAN" | "BEST VALUE" | null;
  tagline: string;
}

export const PROFILE_ACCESS_PACKAGES: readonly ProfileAccessPackage[] = [
  {
    slug: "single-profile",
    name: "Single Profile",
    priceInr: 89,
    credits: 1,
    costPerProfileLabel: "₹89 / profile",
    badge: null,
    tagline: "Unlock 1 complete verified matrimonial profile permanently",
  },
  {
    slug: "starter-package",
    name: "Starter Package",
    priceInr: 499,
    credits: 10,
    costPerProfileLabel: "₹49.90 / profile",
    badge: "POPULAR PLAN",
    tagline: "Unlock any 10 complete profiles with never-expiring credits",
  },
  {
    slug: "premium-package",
    name: "Premium Package",
    priceInr: 799,
    credits: 20,
    costPerProfileLabel: "₹39.95 / profile",
    badge: "BEST VALUE",
    tagline: "Maximum savings to unlock 20 complete profiles with zero expiry",
  },
] as const;

export function getProfileAccessPackageBySlug(
  slug: string | null | undefined
): ProfileAccessPackage | null {
  if (!slug) return null;
  return PROFILE_ACCESS_PACKAGES.find((p) => p.slug === slug) || null;
}

export type PaymentMethodValue = "PHONEPE_QR" | "BANK_TRANSFER";

export const PAYMENT_METHOD_LABELS: Record<PaymentMethodValue, string> = {
  PHONEPE_QR: "PhonePe QR",
  BANK_TRANSFER: "Bank Transfer",
};

export const PHONEPE_QR_DETAILS = {
  heading: "Pay Using PhonePe",
  paymentMethodLabel: "PhonePe QR",
  recipientName: "IRFAN YOUSOUF",
  qrImagePath: "/images/phonepe-qr.jpg",
  instruction:
    "Open PhonePe or another supported UPI app, scan this QR code and complete your payment.",
} as const;

export const BANK_TRANSFER_DETAILS = {
  paymentMethodLabel: "Bank Transfer",
  bankName: "Jammu & Kashmir Bank",
  accountHolderName: "Manzoor Yousuf",
  accountNumber: "0396040100504904",
  ifscCode: "JAKA0BJHOSP",
  instruction: "Transfer the exact package amount to the bank account above.",
} as const;

/** Server-authoritative recipient resolution per payment method. Never mix recipients. */
export function getAuthoritativeRecipientForMethod(method: PaymentMethodValue): string {
  return method === "PHONEPE_QR"
    ? PHONEPE_QR_DETAILS.recipientName
    : BANK_TRANSFER_DETAILS.accountHolderName;
}

export type PackagePurchaseStatusValue =
  | "PENDING_VERIFICATION"
  | "APPROVED"
  | "REJECTED";

export const PACKAGE_PURCHASE_STATUS_LABELS: Record<
  PackagePurchaseStatusValue,
  string
> = {
  PENDING_VERIFICATION: "Pending Verification",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

export const MAX_PAYMENT_SCREENSHOT_BYTES = 2 * 1024 * 1024;
export const MIN_PAYMENT_SCREENSHOT_BYTES = 100;
export const ALLOWED_PAYMENT_SCREENSHOT_MIMES = [
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;
