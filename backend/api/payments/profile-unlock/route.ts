import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@backend/lib/prisma";
import {
  jsonError,
  jsonSuccess,
  withApiAuth,
} from "@backend/lib/api-auth";
import {
  normalizeAndValidateUtr,
  validateScreenshotFile,
} from "@backend/lib/payment-security";
import {
  PROFILE_UNLOCK_CURRENCY,
  PROFILE_UNLOCK_FEE_INR,
  UNLOCK_BANK_DETAILS,
} from "@frontend/lib/payment-config";

function serializePaymentSummary(payment: {
  id: string;
  targetProfileId: string;
  amount: number;
  currency: string;
  bankName: string;
  accountHolderName: string;
  accountNumber: string;
  ifscCode: string;
  transactionReference: string;
  screenshotMimeType: string;
  screenshotFileName: string | null;
  status: string;
  rejectionReason: string | null;
  reviewedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  targetProfile?: {
    id: string;
    district: string;
    user: { id: string; fullName: string };
  };
}) {
  return {
    id: payment.id,
    targetProfileId: payment.targetProfileId,
    amount: payment.amount,
    currency: payment.currency,
    bankName: payment.bankName,
    accountHolderName: payment.accountHolderName,
    accountNumber: payment.accountNumber,
    ifscCode: payment.ifscCode,
    transactionReference: payment.transactionReference,
    screenshotMimeType: payment.screenshotMimeType,
    screenshotFileName: payment.screenshotFileName,
    screenshotUrl: `/api/payments/profile-unlock/${payment.id}/screenshot`,
    status: payment.status,
    rejectionReason: payment.rejectionReason,
    reviewedAt: payment.reviewedAt,
    createdAt: payment.createdAt,
    updatedAt: payment.updatedAt,
    ...(payment.targetProfile ? { targetProfile: payment.targetProfile } : {}),
  };
}

export const GET = withApiAuth(async (req, _ctx, { session }) => {
  const { searchParams } = new URL(req.url);
  const targetProfileId = searchParams.get("targetProfileId")?.trim() || undefined;

  const payments = await prisma.profileUnlockPayment.findMany({
    where: {
      userId: session.userId,
      ...(targetProfileId ? { targetProfileId } : {}),
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      targetProfileId: true,
      amount: true,
      currency: true,
      bankName: true,
      accountHolderName: true,
      accountNumber: true,
      ifscCode: true,
      transactionReference: true,
      screenshotMimeType: true,
      screenshotFileName: true,
      status: true,
      rejectionReason: true,
      reviewedAt: true,
      createdAt: true,
      updatedAt: true,
      targetProfile: {
        select: {
          id: true,
          district: true,
          user: {
            select: {
              id: true,
              fullName: true,
            },
          },
        },
      },
    },
  });

  return jsonSuccess({
    payments: payments.map(serializePaymentSummary),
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

    const targetProfileId = String(formData.get("targetProfileId") ?? "").trim();
    if (!targetProfileId) {
      return jsonError("Target matrimonial profile ID is required.", 400);
    }

    const rawAmount = formData.get("amount");
    if (rawAmount !== null && String(rawAmount).trim() !== "") {
      const parsedAmount = Number(rawAmount);
      if (!Number.isInteger(parsedAmount) || parsedAmount !== PROFILE_UNLOCK_FEE_INR) {
        return jsonError(
          `Full profile access fee must be exactly ₹${PROFILE_UNLOCK_FEE_INR}.`,
          400
        );
      }
    }

    const transactionReference = normalizeAndValidateUtr(
      formData.get("transactionReference")
    );
    if (!transactionReference) {
      return jsonError(
        "Please enter a valid Transaction Reference / UTR number (6–40 letters/digits).",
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

    const targetProfile = await prisma.matrimonialProfile.findUnique({
      where: { id: targetProfileId },
      select: {
        id: true,
        userId: true,
        profileStatus: true,
        district: true,
        user: {
          select: {
            id: true,
            fullName: true,
            status: true,
          },
        },
      },
    });

    if (!targetProfile) {
      return jsonError("Matrimonial profile not found.", 404);
    }

    if (targetProfile.userId === session.userId) {
      return jsonError("You already have full access to your own profile.", 400);
    }

    if (
      targetProfile.profileStatus !== "PUBLISHED" ||
      targetProfile.user.status !== "ACTIVE"
    ) {
      return jsonError("This matrimonial profile is currently unavailable.", 400);
    }

    const existingForPair = await prisma.profileUnlockPayment.findUnique({
      where: {
        userId_targetProfileId: {
          userId: session.userId,
          targetProfileId,
        },
      },
      select: {
        id: true,
        status: true,
      },
    });

    if (existingForPair?.status === "APPROVED") {
      return jsonError("This profile has already been unlocked for your account.", 409);
    }

    if (existingForPair?.status === "PENDING_VERIFICATION") {
      return jsonError(
        "Your ₹190 payment for this profile is already pending verification.",
        409
      );
    }

    const duplicateUtr = await prisma.profileUnlockPayment.findFirst({
      where: {
        transactionReference,
        ...(existingForPair ? { NOT: { id: existingForPair.id } } : {}),
      },
      select: { id: true },
    });

    if (duplicateUtr) {
      return jsonError(
        "This Transaction Reference / UTR number has already been used for another verification request.",
        409
      );
    }

    try {
      const payment = await prisma.$transaction(async (tx) => {
        const record =
          existingForPair && existingForPair.status === "REJECTED"
            ? await tx.profileUnlockPayment.update({
                where: { id: existingForPair.id },
                data: {
                  amount: PROFILE_UNLOCK_FEE_INR,
                  currency: PROFILE_UNLOCK_CURRENCY,
                  bankName: UNLOCK_BANK_DETAILS.bankName,
                  accountHolderName: UNLOCK_BANK_DETAILS.accountHolderName,
                  accountNumber: UNLOCK_BANK_DETAILS.accountNumber,
                  ifscCode: UNLOCK_BANK_DETAILS.ifscCode,
                  transactionReference,
                  screenshotData: screenshotValidation.dataUrl,
                  screenshotMimeType: screenshotValidation.mimeType,
                  screenshotFileName: screenshotValidation.fileName,
                  status: "PENDING_VERIFICATION",
                  rejectionReason: null,
                  adminNotes: null,
                  reviewedById: null,
                  reviewedAt: null,
                },
                select: {
                  id: true,
                  targetProfileId: true,
                  amount: true,
                  currency: true,
                  bankName: true,
                  accountHolderName: true,
                  accountNumber: true,
                  ifscCode: true,
                  transactionReference: true,
                  screenshotMimeType: true,
                  screenshotFileName: true,
                  status: true,
                  rejectionReason: true,
                  reviewedAt: true,
                  createdAt: true,
                  updatedAt: true,
                },
              })
            : await tx.profileUnlockPayment.create({
                data: {
                  userId: session.userId,
                  targetProfileId,
                  amount: PROFILE_UNLOCK_FEE_INR,
                  currency: PROFILE_UNLOCK_CURRENCY,
                  bankName: UNLOCK_BANK_DETAILS.bankName,
                  accountHolderName: UNLOCK_BANK_DETAILS.accountHolderName,
                  accountNumber: UNLOCK_BANK_DETAILS.accountNumber,
                  ifscCode: UNLOCK_BANK_DETAILS.ifscCode,
                  transactionReference,
                  screenshotData: screenshotValidation.dataUrl,
                  screenshotMimeType: screenshotValidation.mimeType,
                  screenshotFileName: screenshotValidation.fileName,
                  status: "PENDING_VERIFICATION",
                },
                select: {
                  id: true,
                  targetProfileId: true,
                  amount: true,
                  currency: true,
                  bankName: true,
                  accountHolderName: true,
                  accountNumber: true,
                  ifscCode: true,
                  transactionReference: true,
                  screenshotMimeType: true,
                  screenshotFileName: true,
                  status: true,
                  rejectionReason: true,
                  reviewedAt: true,
                  createdAt: true,
                  updatedAt: true,
                },
              });

        await tx.notification.create({
          data: {
            userId: session.userId,
            type: "PAYMENT_SUBMITTED",
            title: "Payment Submitted for Verification",
            message: `Your ₹${PROFILE_UNLOCK_FEE_INR} transfer (Ref: ${transactionReference}) for ${targetProfile.user.fullName}'s profile is pending verification by our team.`,
            link: `/profiles/${targetProfileId}`,
          },
        });

        return record;
      });

      return jsonSuccess(
        {
          success: true,
          message:
            "Payment details submitted successfully. Status: Pending Verification. Full profile access will unlock once an admin verifies and approves your payment.",
          payment: serializePaymentSummary(payment),
        },
        existingForPair ? 200 : 201
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        return jsonError(
          "Duplicate payment or transaction reference detected. Please verify your submission.",
          409
        );
      }
      throw error;
    }
  },
  {
    rateLimit: {
      prefix: "profile-unlock",
      maxRequests: 15,
      windowMs: 60 * 1000,
      errorMessage: "Too many payment submission attempts. Please wait a moment.",
    },
  }
);

export type PaymentNextResponse = NextResponse;
