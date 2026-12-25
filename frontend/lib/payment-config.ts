export const PROFILE_UNLOCK_FEE_INR = 190;
export const PROFILE_UNLOCK_CURRENCY = "INR";

export const UNLOCK_BANK_DETAILS = {
  bankName: "Jammu & Kashmir Bank (J&K Bank)",
  accountHolderName: "Manzoor Yousuf",
  accountNumber: "0396040100504904",
  ifscCode: "JAKA0BJHOSP",
  amountInr: PROFILE_UNLOCK_FEE_INR,
  instruction:
    "Transfer ₹190 to the bank account above to unlock the complete matrimonial profile. After payment, submit your transaction details for verification.",
} as const;

export type UnlockPaymentStatusValue =
  | "NONE"
  | "PENDING_VERIFICATION"
  | "APPROVED"
  | "REJECTED";

export const UNLOCK_PAYMENT_STATUS_LABELS: Record<
  Exclude<UnlockPaymentStatusValue, "NONE">,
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
