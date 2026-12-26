import { Prisma } from "@prisma/client";
import { prisma } from "@backend/lib/prisma";
import { jsonError, jsonSuccess, withApiAuth } from "@backend/lib/api-auth";
import {
  normalizeAndValidateUtr,
  validateScreenshotFile,
} from "@backend/lib/payment-security";
import {
  BANK_TRANSFER_DETAILS,
  PAYMENT_METHOD_LABELS,
  PROFILE_ACCESS_CURRENCY,
  getAuthoritativeRecipientForMethod,
  getProfileAccessPackageBySlug,
  type PaymentMethodValue,
} from "@frontend/lib/payment-config";
import {
  notifyPaymentSubmission,
  scheduleBackgroundNotification,
} from "@backend/lib/outbound-notifications";

function serializePackagePayment(payment: {
  id: string;
  userId: string;
  targetProfileId: string | null;
  packageSlug: string;
  packageName: string;
  amount: number;
  currency: string;
  creditsRequested: number;
  paymentMethod: string;
  recipientName: string;
  bankName: string | null;
  accountNumber: string | null;
  ifscCode: string | null;
  transactionReference: string;
  screenshotMimeType: string;
  screenshotFileName: string | null;
  status: string;
  creditsAllocated: boolean;
  rejectionReason: string | null;
  reviewedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: payment.id,
    userId: payment.userId,
    targetProfileId: payment.targetProfileId,
    packageSlug: payment.packageSlug,
    packageName: payment.packageName,
    amount: payment.amount,
    currency: payment.currency,
    creditsRequested: payment.creditsRequested,
    paymentMethod: payment.paymentMethod,
    recipientName: payment.recipientName,
    bankName: payment.bankName,
    accountNumber: payment.accountNumber,
    ifscCode: payment.ifscCode,
    transactionReference: payment.transactionReference,
    screenshotMimeType: payment.screenshotMimeType,
    screenshotFileName: payment.screenshotFileName,
    screenshotUrl: `/api/payments/package-purchase/${payment.id}/screenshot`,
    status: payment.status,
    creditsAllocated: payment.creditsAllocated,
    rejectionReason: payment.rejectionReason,
    reviewedAt: payment.reviewedAt,
    createdAt: payment.createdAt,
    updatedAt: payment.updatedAt,
  };
}

const PAYMENT_SAFE_SELECT = {
  id: true,
  userId: true,
  targetProfileId: true,
  packageSlug: true,
  packageName: true,
  amount: true,
  currency: true,
  creditsRequested: true,
  paymentMethod: true,
  recipientName: true,
  bankName: true,
  accountNumber: true,
  ifscCode: true,
  transactionReference: true,
  screenshotMimeType: true,
  screenshotFileName: true,
  status: true,
  creditsAllocated: true,
  rejectionReason: true,
  reviewedAt: true,
  createdAt: true,
  updatedAt: true,
} as const;

export const GET = withApiAuth(async (_req, _ctx, { session }) => {
  const [user, payments, ledgerEntries, unlockedCount] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        profileCreditsAvailable: true,
        profileCreditsPurchased: true,
      },
    }),
    prisma.packagePurchasePayment.findMany({
      where: { userId: session.userId },
      orderBy: { createdAt: "desc" },
      select: PAYMENT_SAFE_SELECT,
    }),
    prisma.creditLedgerEntry.findMany({
      where: { userId: session.userId },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: {
        id: true,
        entryType: true,
        delta: true,
        balanceAfter: true,
        description: true,
        createdAt: true,
      },
    }),
    prisma.profileUnlock.count({
      where: { userId: session.userId },
    }),
  ]);

  return jsonSuccess({
    credits: {
      availableCredits: user?.profileCreditsAvailable ?? 0,
      totalCreditsPurchased: user?.profileCreditsPurchased ?? 0,
      profilesUnlockedCount: unlockedCount,
    },
    payments: payments.map(serializePackagePayment),
    ledgerEntries,
  });
});

export const POST = withApiAuth(
  async (req, _ctx, { session }): Promise<Response> => {
    const contentType = req.headers.get("content-type") || "";
    if (!contentType.toLowerCase().includes("multipart/form-data")) {
      return jsonError(
        "Payment submission must use multipart/form-data with a screenshot image.",
        400
      );
    }

    let formData: FormData;
    try {
      formData = await req.formData();
    } catch {
      return jsonError("Unable to parse payment submission form data.", 400);
    }

    const packageSlug = String(formData.get("packageSlug") ?? "").trim();
    const pkg = getProfileAccessPackageBySlug(packageSlug);
    if (!pkg) {
      return jsonError(
        "Please select a valid profile access package (Single Profile, Starter Package, or Premium Package).",
        400
      );
    }

    const rawAmount = formData.get("amount");
    if (rawAmount !== null && String(rawAmount).trim() !== "") {
      const parsedAmount = Number(rawAmount);
      if (!Number.isInteger(parsedAmount) || parsedAmount !== pkg.priceInr) {
        return jsonError(
          `Selected package ${pkg.name} requires exact payment of ₹${pkg.priceInr}.`,
          400
        );
      }
    }

    const rawMethod = String(formData.get("paymentMethod") ?? "").trim();
    if (rawMethod !== "PHONEPE_QR" && rawMethod !== "BANK_TRANSFER") {
      return jsonError(
        "Please select a valid payment method: PhonePe QR or Bank Transfer.",
        400
      );
    }
    const paymentMethod: PaymentMethodValue = rawMethod;

    const confirmMethodRaw = String(formData.get("confirmMethod") ?? "").trim().toLowerCase();
    if (confirmMethodRaw !== "true" && confirmMethodRaw !== "1" && confirmMethodRaw !== "on") {
      return jsonError(
        "Please confirm your selected payment method before submitting.",
        400
      );
    }

    const transactionReference = normalizeAndValidateUtr(
      formData.get("transactionReference")
    );
    if (!transactionReference) {
      return jsonError(
        "Please enter a valid UTR / Transaction Reference Number (6–40 letters/digits).",
        400
      );
    }

    const screenshotEntry = formData.get("screenshot");
    if (
      !screenshotEntry ||
      typeof screenshotEntry === "string" ||
      typeof (screenshotEntry as Blob).arrayBuffer !== "function"
    ) {
      return jsonError(
        "Please upload your payment screenshot (PNG, JPEG, or WebP, max 2 MB).",
        400
      );
    }

    const screenshotValidation = await validateScreenshotFile(
      screenshotEntry as Blob & { name?: string }
    );
    if (!screenshotValidation.ok) {
      return jsonError(screenshotValidation.error, 400);
    }

    const rawTargetProfileId = String(formData.get("targetProfileId") ?? "").trim();
    let validatedTargetProfileId: string | null = null;
    if (rawTargetProfileId) {
      const targetProfile = await prisma.matrimonialProfile.findUnique({
        where: { id: rawTargetProfileId },
        select: { id: true, profileStatus: true, user: { select: { status: true } } },
      });
      if (
        targetProfile &&
        targetProfile.profileStatus === "PUBLISHED" &&
        targetProfile.user.status === "ACTIVE"
      ) {
        validatedTargetProfileId = targetProfile.id;
      }
    }

    const resubmitPaymentId = String(formData.get("resubmitPaymentId") ?? "").trim();
    const authoritativeRecipient = getAuthoritativeRecipientForMethod(paymentMethod);
    const bankSnapshot =
      paymentMethod === "BANK_TRANSFER"
        ? {
            bankName: BANK_TRANSFER_DETAILS.bankName,
            accountNumber: BANK_TRANSFER_DETAILS.accountNumber,
            ifscCode: BANK_TRANSFER_DETAILS.ifscCode,
          }
        : {
            bankName: null,
            accountNumber: null,
            ifscCode: null,
          };

    let existingRejected: { id: string } | null = null;
    if (resubmitPaymentId) {
      const candidate = await prisma.packagePurchasePayment.findUnique({
        where: { id: resubmitPaymentId },
        select: { id: true, userId: true, status: true, creditsAllocated: true },
      });
      if (!candidate || candidate.userId !== session.userId) {
        return jsonError("Original payment record was not found for resubmission.", 404);
      }
      if (candidate.status !== "REJECTED" || candidate.creditsAllocated) {
        return jsonError(
          "Only rejected payments can be corrected and resubmitted.",
          409
        );
      }
      existingRejected = { id: candidate.id };
    } else {
      const pendingCount = await prisma.packagePurchasePayment.count({
        where: { userId: session.userId, status: "PENDING_VERIFICATION" },
      });
      if (pendingCount >= 5) {
        return jsonError(
          "You already have multiple package payments pending verification. Please wait for admin review before submitting another.",
          429
        );
      }
    }

    const duplicateUtr = await prisma.packagePurchasePayment.findFirst({
      where: {
        transactionReference,
        ...(existingRejected ? { NOT: { id: existingRejected.id } } : {}),
      },
      select: { id: true },
    });

    if (duplicateUtr) {
      return jsonError(
        "This UTR / Transaction Reference Number has already been submitted for another payment.",
        409
      );
    }

    try {
      const payment = await prisma.$transaction(async (tx) => {
        const record = existingRejected
          ? await tx.packagePurchasePayment.update({
              where: { id: existingRejected.id },
              data: {
                packageSlug: pkg.slug,
                packageName: pkg.name,
                amount: pkg.priceInr,
                currency: PROFILE_ACCESS_CURRENCY,
                creditsRequested: pkg.credits,
                paymentMethod,
                recipientName: authoritativeRecipient,
                bankName: bankSnapshot.bankName,
                accountNumber: bankSnapshot.accountNumber,
                ifscCode: bankSnapshot.ifscCode,
                targetProfileId: validatedTargetProfileId,
                transactionReference,
                screenshotData: screenshotValidation.dataUrl,
                screenshotMimeType: screenshotValidation.mimeType,
                screenshotFileName: screenshotValidation.fileName,
                status: "PENDING_VERIFICATION",
                creditsAllocated: false,
                rejectionReason: null,
                adminNotes: null,
                reviewedById: null,
                reviewedAt: null,
              },
              select: PAYMENT_SAFE_SELECT,
            })
          : await tx.packagePurchasePayment.create({
              data: {
                userId: session.userId,
                targetProfileId: validatedTargetProfileId,
                packageSlug: pkg.slug,
                packageName: pkg.name,
                amount: pkg.priceInr,
                currency: PROFILE_ACCESS_CURRENCY,
                creditsRequested: pkg.credits,
                paymentMethod,
                recipientName: authoritativeRecipient,
                bankName: bankSnapshot.bankName,
                accountNumber: bankSnapshot.accountNumber,
                ifscCode: bankSnapshot.ifscCode,
                transactionReference,
                screenshotData: screenshotValidation.dataUrl,
                screenshotMimeType: screenshotValidation.mimeType,
                screenshotFileName: screenshotValidation.fileName,
                status: "PENDING_VERIFICATION",
                creditsAllocated: false,
              },
              select: PAYMENT_SAFE_SELECT,
            });

        await tx.notification.create({
          data: {
            userId: session.userId,
            type: "PAYMENT_SUBMITTED",
            title: "Package Payment Pending Verification",
            message: `Your ₹${pkg.priceInr} payment for ${pkg.name} (${pkg.credits} profile credit${pkg.credits === 1 ? "" : "s"}, Ref: ${transactionReference}) is awaiting admin verification.`,
            link: "/dashboard",
          },
        });

        return record;
      });

      scheduleBackgroundNotification(() =>
        notifyPaymentSubmission({
          paymentId: payment.id,
          submissionRevisionKey: String(payment.updatedAt.getTime()),
          userName: session.fullName,
          userEmail: session.email,
          packageName: payment.packageName,
          amountInr: payment.amount,
          creditsRequested: payment.creditsRequested,
          paymentMethod: PAYMENT_METHOD_LABELS[paymentMethod] || paymentMethod,
          transactionReference: payment.transactionReference,
        })
      );

      return jsonSuccess(
        {
          success: true,
          message:
            "Payment submitted for verification. Credits will be added to your account as soon as an admin approves your payment.",
          payment: serializePackagePayment(payment),
        },
        existingRejected ? 200 : 201
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        return jsonError(
          "This UTR / Transaction Reference Number has already been submitted.",
          409
        );
      }
      throw error;
    }
  },
  {
    rateLimit: {
      prefix: "package-purchase",
      maxRequests: 15,
      windowMs: 60 * 1000,
      errorMessage: "Too many payment submission attempts. Please wait a moment.",
    },
  }
);
