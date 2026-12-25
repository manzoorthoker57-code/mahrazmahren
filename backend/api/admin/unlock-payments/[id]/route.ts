import { z } from "zod";
import { prisma } from "@backend/lib/prisma";
import {
  ADMIN_ROLES,
  jsonError,
  jsonSuccess,
  parseSafeJsonObject,
  withApiAuth,
} from "@backend/lib/api-auth";

const reviewSchema = z
  .object({
    status: z.enum(["APPROVED", "REJECTED"]),
    rejectionReason: z.string().trim().max(500).optional(),
    adminNotes: z.string().trim().max(500).optional(),
  })
  .strict();

export const PUT = withApiAuth<{ params: Promise<{ id: string }> }>(
  async (req, { params }, { session, ip }) => {
    const parsedBody = await parseSafeJsonObject(req);
    if (!parsedBody.ok) {
      return parsedBody.response;
    }

    const { status, rejectionReason, adminNotes } = reviewSchema.parse(
      parsedBody.data
    );

    if (status === "REJECTED" && (!rejectionReason || rejectionReason.length < 3)) {
      return jsonError(
        "Please provide a clear rejection reason (at least 3 characters) so the user can submit corrected payment details.",
        400
      );
    }

    const { id } = await params;

    const existing = await prisma.profileUnlockPayment.findUnique({
      where: { id },
      select: {
        id: true,
        userId: true,
        targetProfileId: true,
        amount: true,
        transactionReference: true,
        status: true,
        user: {
          select: {
            id: true,
            fullName: true,
          },
        },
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

    if (!existing) {
      return jsonError("Payment verification record not found.", 404);
    }

    if (existing.status === "APPROVED") {
      return jsonError(
        "This payment has already been approved and unlocked.",
        409
      );
    }

    if (existing.status === status) {
      return jsonError(
        `This payment is already marked as ${status.toLowerCase()}.`,
        409
      );
    }

    const reviewedAt = new Date();

    const updated = await prisma.$transaction(async (tx) => {
      const payment = await tx.profileUnlockPayment.update({
        where: { id },
        data: {
          status,
          rejectionReason: status === "REJECTED" ? rejectionReason! : null,
          adminNotes: adminNotes || null,
          reviewedById: session.userId,
          reviewedAt,
        },
        select: {
          id: true,
          userId: true,
          targetProfileId: true,
          amount: true,
          currency: true,
          transactionReference: true,
          status: true,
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
            },
          },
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
          adminId: session.userId,
          action: `UNLOCK_PAYMENT_${status}`,
          targetResource: id,
          ipAddress: ip,
          details:
            status === "APPROVED"
              ? `Approved ₹${existing.amount} profile unlock payment (UTR ${existing.transactionReference}) by ${existing.user.fullName} for profile ${existing.targetProfileId}`
              : `Rejected ₹${existing.amount} profile unlock payment (UTR ${existing.transactionReference}): ${rejectionReason}`,
        },
      });

      await tx.notification.create({
        data: {
          userId: existing.userId,
          type: status === "APPROVED" ? "PAYMENT_APPROVED" : "PAYMENT_REJECTED",
          title:
            status === "APPROVED"
              ? "Full Profile Unlocked"
              : "Payment Verification Rejected",
          message:
            status === "APPROVED"
              ? `Your ₹${existing.amount} payment (Ref: ${existing.transactionReference}) for ${existing.targetProfile.user.fullName}'s profile has been verified and approved. You now have full profile access.`
              : `Your ₹${existing.amount} payment (Ref: ${existing.transactionReference}) for ${existing.targetProfile.user.fullName}'s profile was rejected: ${rejectionReason}. Please submit corrected payment details.`,
          link: `/profiles/${existing.targetProfileId}`,
        },
      });

      return payment;
    });

    return jsonSuccess({
      success: true,
      message:
        status === "APPROVED"
          ? `Payment verified and approved. ${existing.user.fullName} now has full access to ${existing.targetProfile.user.fullName}'s profile.`
          : `Payment rejected. ${existing.user.fullName} has been notified to submit corrected payment details.`,
      payment: {
        ...updated,
        screenshotUrl: `/api/payments/profile-unlock/${updated.id}/screenshot`,
      },
    });
  },
  { roles: ADMIN_ROLES }
);
