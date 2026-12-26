import { prisma, SAFE_PHOTO_SELECT } from "@backend/lib/prisma";
import { getSession } from "@backend/lib/auth";
import { getNotificationProviderSummary } from "@backend/lib/outbound-notifications";

export async function getAdminPageData() {
  const session = await getSession();
  if (
    !session ||
    (session.role !== "ADMIN" && session.role !== "SUPER_ADMIN" && session.role !== "MODERATOR")
  ) {
    return null;
  }

  const [
    userStatusCounts,
    profileStatusCounts,
    pendingReports,
    activeSubscriptions,
    pendingPackagePaymentsCount,
    pendingApprovals,
    usersList,
    reportsList,
    inquiriesList,
    auditLogsList,
    plansList,
    packagePaymentsList,
  ] = await Promise.all([
    prisma.user.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
    prisma.matrimonialProfile.groupBy({
      by: ["profileStatus"],
      _count: { _all: true },
    }),
    prisma.report.count({ where: { status: "PENDING" } }),
    prisma.userSubscription.count({ where: { status: "ACTIVE" } }),
    prisma.packagePurchasePayment.count({ where: { status: "PENDING_VERIFICATION" } }),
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
        profile: {
          select: {
            id: true,
            district: true,
            profileCreatedBy: true,
            highestEducation: true,
            profession: true,
          },
        },
      },
      orderBy: { createdAt: "asc" },
      take: 50,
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
        profileCreditsAvailable: true,
        profileCreditsPurchased: true,
        createdAt: true,
        lastLoginAt: true,
        profile: {
          select: {
            id: true,
            district: true,
            highestEducation: true,
            profession: true,
            isVerified: true,
            profileStatus: true,
            completionPercentage: true,
            maritalStatus: true,
            height: true,
            headline: true,
            familyType: true,
            fathersName: true,
            mothersName: true,
            fathersOccupation: true,
            mothersOccupation: true,
            siblingsDetails: true,
            photos: {
              select: SAFE_PHOTO_SELECT,
              orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
              take: 1,
            },
          },
        },
        subscription: { include: { plan: true } },
        _count: {
          select: {
            profileUnlocks: true,
            packagePurchasesSubmitted: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.report.findMany({
      include: {
        reporter: { select: { fullName: true, email: true } },
        reportedUser: { select: { fullName: true, email: true } },
        reportedProfile: {
          select: { id: true, district: true, profileStatus: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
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
      take: 50,
    }),
    prisma.subscriptionPlan.findMany({
      orderBy: { price: "asc" },
    }),
    prisma.packagePurchasePayment.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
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
    }),
  ]);

  let totalUsers = 0;
  let pendingApprovalsCount = 0;
  let suspendedUsers = 0;
  for (const row of userStatusCounts) {
    totalUsers += row._count._all;
    if (row.status === "PENDING_APPROVAL") pendingApprovalsCount = row._count._all;
    if (row.status === "SUSPENDED") suspendedUsers = row._count._all;
  }

  let publishedProfiles = 0;
  let pendingProfiles = 0;
  for (const row of profileStatusCounts) {
    if (row.profileStatus === "PUBLISHED") publishedProfiles = row._count._all;
    if (row.profileStatus === "DRAFT" || row.profileStatus === "PENDING_REVIEW") {
      pendingProfiles += row._count._all;
    }
  }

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
      pendingPackagePaymentsCount,
    },
    pendingApprovals,
    usersList,
    reportsList,
    inquiriesList,
    auditLogsList,
    plansList,
    packagePaymentsList: packagePaymentsList.map((p) => ({
      ...p,
      screenshotUrl: `/api/payments/package-purchase/${p.id}/screenshot`,
    })),
    notificationSummary: getNotificationProviderSummary(),
  };
}
