import { prisma } from "@backend/lib/prisma";
import { getSession } from "@backend/lib/auth";

export async function getAdminPageData() {
  const session = await getSession();
  if (
    !session ||
    (session.role !== "ADMIN" && session.role !== "SUPER_ADMIN" && session.role !== "MODERATOR")
  ) {
    return null;
  }

  const [
    totalUsers,
    pendingApprovalsCount,
    publishedProfiles,
    pendingProfiles,
    suspendedUsers,
    pendingReports,
    activeSubscriptions,
    pendingUnlockPaymentsCount,
    pendingApprovals,
    usersList,
    reportsList,
    inquiriesList,
    auditLogsList,
    plansList,
    unlockPaymentsList,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { status: "PENDING_APPROVAL" } }),
    prisma.matrimonialProfile.count({ where: { profileStatus: "PUBLISHED" } }),
    prisma.matrimonialProfile.count({
      where: { profileStatus: { in: ["DRAFT", "PENDING_REVIEW"] } },
    }),
    prisma.user.count({ where: { status: "SUSPENDED" } }),
    prisma.report.count({ where: { status: "PENDING" } }),
    prisma.userSubscription.count({ where: { status: "ACTIVE" } }),
    prisma.profileUnlockPayment.count({ where: { status: "PENDING_VERIFICATION" } }),
    prisma.user.findMany({
      where: { status: "PENDING_APPROVAL" },
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        countryCode: true,
        dateOfBirth: true,
        gender: true,
        currentCountry: true,
        role: true,
        status: true,
        isEmailVerified: true,
        createdAt: true,
        profile: true,
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.user.findMany({
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        countryCode: true,
        dateOfBirth: true,
        gender: true,
        currentCountry: true,
        role: true,
        status: true,
        isEmailVerified: true,
        createdAt: true,
        lastLoginAt: true,
        profile: true,
        subscription: { include: { plan: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.report.findMany({
      include: {
        reporter: { select: { fullName: true, email: true } },
        reportedUser: { select: { fullName: true, email: true } },
        reportedProfile: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.contactInquiry.findMany({
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
    prisma.adminAuditLog.findMany({
      include: {
        admin: { select: { fullName: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.subscriptionPlan.findMany({
      orderBy: { price: "asc" },
    }),
    prisma.profileUnlockPayment.findMany({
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
    }),
  ]);

  return {
    session,
    metrics: {
      totalUsers,
      pendingApprovalsCount,
      publishedProfiles,
      pendingProfiles,
      suspendedUsers,
      pendingReports,
      activeSubscriptions,
      pendingUnlockPaymentsCount,
    },
    pendingApprovals,
    usersList,
    reportsList,
    inquiriesList,
    auditLogsList,
    plansList,
    unlockPaymentsList: unlockPaymentsList.map((p) => ({
      ...p,
      screenshotUrl: `/api/payments/profile-unlock/${p.id}/screenshot`,
    })),
  };
}
