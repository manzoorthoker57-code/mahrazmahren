import { prisma } from "@backend/lib/prisma";
import { ADMIN_ROLES, jsonSuccess, withApiAuth } from "@backend/lib/api-auth";

export const GET = withApiAuth(
  async () => {
    const payments = await prisma.profileUnlockPayment.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        userId: true,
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

    return jsonSuccess({
      unlockPayments: payments.map((p) => ({
        ...p,
        screenshotUrl: `/api/payments/profile-unlock/${p.id}/screenshot`,
      })),
    });
  },
  { roles: ADMIN_ROLES }
);
