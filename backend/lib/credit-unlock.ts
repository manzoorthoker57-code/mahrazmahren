import { Prisma } from "@prisma/client";
import { prisma } from "@backend/lib/prisma";
import {
  PACKAGE_PURCHASE_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  type PaymentMethodValue,
} from "@frontend/lib/payment-config";

export type UnlockWithCreditResult =
  | {
      ok: true;
      alreadyUnlocked: boolean;
      creditsRemaining: number;
      targetProfileName: string;
    }
  | {
      ok: false;
      status: number;
      code:
        | "NOT_FOUND"
        | "OWN_PROFILE"
        | "UNAVAILABLE"
        | "INSUFFICIENT_CREDITS";
      error: string;
    };

/**
 * Atomically unlocks a published matrimonial profile using 1 profile credit.
 * - Permanent: if already unlocked by this user, returns success with 0 deduction.
 * - Safe against concurrency & negative balance via conditional UPDATE + unique constraint.
 */
export async function unlockProfileWithCredit(
  userId: string,
  targetProfileId: string
): Promise<UnlockWithCreditResult> {
  const profileHeader = await prisma.matrimonialProfile.findUnique({
    where: { id: targetProfileId },
    select: {
      id: true,
      userId: true,
      district: true,
      profileStatus: true,
      user: {
        select: {
          id: true,
          fullName: true,
          status: true,
        },
      },
    },
  });

  if (!profileHeader) {
    return {
      ok: false,
      status: 404,
      code: "NOT_FOUND",
      error: "Matrimonial profile not found.",
    };
  }

  if (profileHeader.userId === userId) {
    const selfUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { profileCreditsAvailable: true },
    });
    return {
      ok: true,
      alreadyUnlocked: true,
      creditsRemaining: selfUser?.profileCreditsAvailable ?? 0,
      targetProfileName: profileHeader.user.fullName,
    };
  }

  if (
    profileHeader.profileStatus !== "PUBLISHED" ||
    profileHeader.user.status !== "ACTIVE"
  ) {
    return {
      ok: false,
      status: 400,
      code: "UNAVAILABLE",
      error: "This matrimonial profile is currently unavailable.",
    };
  }

  const blocked = await prisma.block.findFirst({
    where: {
      OR: [
        { blockerId: userId, blockedId: profileHeader.userId },
        { blockerId: profileHeader.userId, blockedId: userId },
      ],
    },
    select: { id: true },
  });

  if (blocked) {
    return {
      ok: false,
      status: 404,
      code: "NOT_FOUND",
      error: "Matrimonial profile not found.",
    };
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const existingUnlock = await tx.profileUnlock.findUnique({
        where: {
          userId_targetProfileId: {
            userId,
            targetProfileId,
          },
        },
        select: { id: true },
      });

      if (existingUnlock) {
        const currentUser = await tx.user.findUnique({
          where: { id: userId },
          select: { profileCreditsAvailable: true },
        });
        return {
          ok: true as const,
          alreadyUnlocked: true,
          creditsRemaining: currentUser?.profileCreditsAvailable ?? 0,
          targetProfileName: profileHeader.user.fullName,
        };
      }

      // Conditional atomic decrement: guarantees balance never drops below 0
      const updatedRows = await tx.$queryRaw<
        Array<{ profileCreditsAvailable: number }>
      >`
        UPDATE "public"."User"
        SET "profileCreditsAvailable" = "profileCreditsAvailable" - 1,
            "updatedAt" = NOW()
        WHERE "id" = ${userId}
          AND "profileCreditsAvailable" >= 1
        RETURNING "profileCreditsAvailable"
      `;

      if (updatedRows.length === 0) {
        return {
          ok: false as const,
          status: 402,
          code: "INSUFFICIENT_CREDITS" as const,
          error:
            "You have 0 available profile credits. Please purchase a profile access package first.",
        };
      }

      const newBalance = updatedRows[0].profileCreditsAvailable;

      const ledgerEntry = await tx.creditLedgerEntry.create({
        data: {
          userId,
          entryType: "PROFILE_UNLOCK_DEBIT",
          delta: -1,
          balanceAfter: newBalance,
          targetProfileId,
          description: `Unlocked full profile of ${profileHeader.user.fullName} (${profileHeader.district})`,
        },
        select: { id: true },
      });

      await tx.profileUnlock.create({
        data: {
          userId,
          targetProfileId,
          creditsUsed: 1,
          ledgerEntryId: ledgerEntry.id,
        },
      });

      await tx.notification.create({
        data: {
          userId,
          type: "PROFILE_UNLOCKED",
          title: "Full Profile Unlocked",
          message: `1 credit used to unlock ${profileHeader.user.fullName}'s profile permanently. Remaining credits: ${newBalance}.`,
          link: `/profiles/${targetProfileId}`,
        },
      });

      return {
        ok: true as const,
        alreadyUnlocked: false,
        creditsRemaining: newBalance,
        targetProfileName: profileHeader.user.fullName,
      };
    });
  } catch (error) {
    // Concurrent double-click on same profile hits P2002 and rolls back deduction automatically
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const currentUser = await prisma.user.findUnique({
        where: { id: userId },
        select: { profileCreditsAvailable: true },
      });
      return {
        ok: true,
        alreadyUnlocked: true,
        creditsRemaining: currentUser?.profileCreditsAvailable ?? 0,
        targetProfileName: profileHeader.user.fullName,
      };
    }
    throw error;
  }
}

export type ReviewPackagePaymentResult =
  | {
      ok: true;
      message: string;
      payment: Record<string, unknown>;
    }
  | {
      ok: false;
      status: number;
      error: string;
    };

/**
 * Atomically approves or rejects a pending package purchase payment.
 * - On APPROVE: guarded conditional update + unique CreditLedgerEntry.purchasePaymentId prevents duplicate allocation.
 * - On REJECT: never allocates credits; notifies user so they can submit corrected details.
 */
export async function reviewPackagePurchasePayment(params: {
  paymentId: string;
  adminId: string;
  status: "APPROVED" | "REJECTED";
  rejectionReason?: string;
  adminNotes?: string;
  ip: string | null;
}): Promise<ReviewPackagePaymentResult> {
  const { paymentId, adminId, status, rejectionReason, adminNotes, ip } = params;

  if (status === "REJECTED" && (!rejectionReason || rejectionReason.trim().length < 3)) {
    return {
      ok: false,
      status: 400,
      error:
        "Please provide a clear rejection reason (at least 3 characters) so the user can submit corrected payment details.",
    };
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const existing = await tx.packagePurchasePayment.findUnique({
        where: { id: paymentId },
        select: {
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
          transactionReference: true,
          status: true,
          creditsAllocated: true,
          user: {
            select: {
              id: true,
              fullName: true,
              email: true,
            },
          },
        },
      });

      if (!existing) {
        return {
          ok: false as const,
          status: 404,
          error: "Package payment record not found.",
        };
      }

      if (existing.status === "APPROVED" || existing.creditsAllocated) {
        return {
          ok: false as const,
          status: 409,
          error: "This payment has already been approved and credits have been allocated.",
        };
      }

      const reviewedAt = new Date();
      const methodLabel =
        PAYMENT_METHOD_LABELS[existing.paymentMethod as PaymentMethodValue] ||
        existing.paymentMethod;

      if (status === "REJECTED") {
        if (existing.status === "REJECTED") {
          return {
            ok: false as const,
            status: 409,
            error: "This payment is already marked as rejected.",
          };
        }

        const rejectedPayment = await tx.packagePurchasePayment.update({
          where: { id: existing.id },
          data: {
            status: "REJECTED",
            creditsAllocated: false,
            rejectionReason: rejectionReason!.trim(),
            adminNotes: adminNotes?.trim() || null,
            reviewedById: adminId,
            reviewedAt,
          },
          select: {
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
            status: true,
            creditsAllocated: true,
            rejectionReason: true,
            adminNotes: true,
            reviewedById: true,
            reviewedAt: true,
            createdAt: true,
            updatedAt: true,
            user: {
              select: {
                id: true,
                fullName: true,
                email: true,
                profileCreditsAvailable: true,
                profileCreditsPurchased: true,
              },
            },
            reviewedBy: {
              select: {
                id: true,
                fullName: true,
                email: true,
              },
            },
          },
        });

        await tx.adminAuditLog.create({
          data: {
            adminId,
            action: "PACKAGE_PAYMENT_REJECTED",
            targetResource: existing.id,
            ipAddress: ip,
            details: `Rejected ₹${existing.amount} ${existing.packageName} (${methodLabel} to ${existing.recipientName}, UTR ${existing.transactionReference}) for ${existing.user.fullName}: ${rejectionReason!.trim()}`,
          },
        });

        await tx.notification.create({
          data: {
            userId: existing.userId,
            type: "PAYMENT_REJECTED",
            title: `${PACKAGE_PURCHASE_STATUS_LABELS.REJECTED}: ${existing.packageName}`,
            message: `Your ₹${existing.amount} ${methodLabel} payment (Ref: ${existing.transactionReference}) was rejected: ${rejectionReason!.trim()}. You can submit corrected payment details from your dashboard.`,
            link: `/dashboard/credits?resubmit=${existing.id}`,
          },
        });

        return {
          ok: true as const,
          message: `Payment rejected. No credits were added and ${existing.user.fullName} has been notified to resubmit corrected details.`,
          payment: {
            ...rejectedPayment,
            screenshotUrl: `/api/payments/package-purchase/${rejectedPayment.id}/screenshot`,
          },
        };
      }

      // Atomic transition check: guarantees credits can NEVER be allocated more than once
      const claimed = await tx.$queryRaw<Array<{ id: string }>>`
        UPDATE "public"."PackagePurchasePayment"
        SET "status" = 'APPROVED'::"public"."PackagePurchaseStatus",
            "creditsAllocated" = true,
            "rejectionReason" = NULL,
            "adminNotes" = ${adminNotes?.trim() || null},
            "reviewedById" = ${adminId},
            "reviewedAt" = ${reviewedAt},
            "updatedAt" = ${reviewedAt}
        WHERE "id" = ${existing.id}
          AND "status" <> 'APPROVED'::"public"."PackagePurchaseStatus"
          AND "creditsAllocated" = false
        RETURNING "id"
      `;

      if (claimed.length === 0) {
        return {
          ok: false as const,
          status: 409,
          error: "This payment has already been approved and credits have been allocated.",
        };
      }

      const updatedUser = await tx.user.update({
        where: { id: existing.userId },
        data: {
          profileCreditsAvailable: { increment: existing.creditsRequested },
          profileCreditsPurchased: { increment: existing.creditsRequested },
        },
        select: {
          profileCreditsAvailable: true,
          profileCreditsPurchased: true,
        },
      });

      await tx.creditLedgerEntry.create({
        data: {
          userId: existing.userId,
          entryType: "PURCHASE_CREDIT",
          delta: existing.creditsRequested,
          balanceAfter: updatedUser.profileCreditsAvailable,
          purchasePaymentId: existing.id,
          createdByAdminId: adminId,
          description: `Approved ${existing.packageName} (+${existing.creditsRequested} credit${existing.creditsRequested === 1 ? "" : "s"}) via ${methodLabel} (UTR ${existing.transactionReference})`,
        },
      });

      const approvedPayment = await tx.packagePurchasePayment.findUniqueOrThrow({
        where: { id: existing.id },
        select: {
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
          status: true,
          creditsAllocated: true,
          rejectionReason: true,
          adminNotes: true,
          reviewedById: true,
          reviewedAt: true,
          createdAt: true,
          updatedAt: true,
          user: {
            select: {
              id: true,
              fullName: true,
              email: true,
              profileCreditsAvailable: true,
              profileCreditsPurchased: true,
            },
          },
          reviewedBy: {
            select: {
              id: true,
              fullName: true,
              email: true,
            },
          },
        },
      });

      await tx.adminAuditLog.create({
        data: {
          adminId,
          action: "PACKAGE_PAYMENT_APPROVED",
          targetResource: existing.id,
          ipAddress: ip,
          details: `Approved ₹${existing.amount} ${existing.packageName} (+${existing.creditsRequested} credits) via ${methodLabel} to ${existing.recipientName} (UTR ${existing.transactionReference}) for ${existing.user.fullName}. New balance: ${updatedUser.profileCreditsAvailable}.`,
        },
      });

      await tx.notification.create({
        data: {
          userId: existing.userId,
          type: "PAYMENT_APPROVED",
          title: `${existing.creditsRequested} Profile Credit${existing.creditsRequested === 1 ? "" : "s"} Added`,
          message: `Your ₹${existing.amount} ${methodLabel} payment (Ref: ${existing.transactionReference}) for ${existing.packageName} was approved. You now have ${updatedUser.profileCreditsAvailable} available credit(s).`,
          link: existing.targetProfileId
            ? `/profiles/${existing.targetProfileId}`
            : "/discover",
        },
      });

      return {
        ok: true as const,
        message: `Payment approved. ${existing.creditsRequested} credit${existing.creditsRequested === 1 ? "" : "s"} allocated to ${existing.user.fullName} (Balance: ${updatedUser.profileCreditsAvailable}).`,
        payment: {
          ...approvedPayment,
          screenshotUrl: `/api/payments/package-purchase/${approvedPayment.id}/screenshot`,
        },
      };
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return {
        ok: false,
        status: 409,
        error: "Credits for this payment have already been allocated.",
      };
    }
    throw error;
  }
}
