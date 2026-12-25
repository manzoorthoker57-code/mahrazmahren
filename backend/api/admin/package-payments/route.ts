import { prisma } from "@backend/lib/prisma";
import { ADMIN_ROLES, jsonSuccess, withApiAuth } from "@backend/lib/api-auth";

export const GET = withApiAuth(
  async () => {
    const payments = await prisma.packagePurchasePayment.findMany({
      orderBy: { createdAt: "desc" },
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
        screenshotMimeType: true,
        screenshotFileName: true,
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

    return jsonSuccess({
      packagePayments: payments.map((p) => ({
        ...p,
        screenshotUrl: `/api/payments/package-purchase/${p.id}/screenshot`,
      })),
    });
  },
  { roles: ADMIN_ROLES }
);
