import { Prisma } from "@prisma/client";
import { prisma, SAFE_MEMBER_SELECT, SAFE_PHOTO_SELECT } from "@backend/lib/prisma";
import { calculateAge, getSession } from "@backend/lib/auth";

const INTEREST_USER_SELECT = {
  ...SAFE_MEMBER_SELECT,
  profile: {
    include: {
      photos: {
        select: SAFE_PHOTO_SELECT,
        orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
        take: 1,
      },
    },
  },
} satisfies Prisma.UserSelect;

const MATCH_USER_SELECT = {
  ...SAFE_MEMBER_SELECT,
  email: true,
  phone: true,
  countryCode: true,
  profile: {
    include: {
      photos: {
        select: SAFE_PHOTO_SELECT,
        orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
        take: 1,
      },
    },
  },
} satisfies Prisma.UserSelect;

export async function getDashboardPageData() {
  const session = await getSession();
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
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
      profile: {
        include: {
          photos: {
            select: SAFE_PHOTO_SELECT,
            orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
          },
          partnerPreference: true,
        },
      },
      subscription: {
        include: { plan: true },
      },
    },
  });

  if (!user) return null;

  const [
    receivedInterestsCount,
    mutualMatchesCount,
    shortlistsCount,
    unreadMessagesCount,
    recentReceivedInterests,
    profilesUnlockedCount,
    unlockedProfiles,
    packagePaymentHistory,
  ] = await Promise.all([
    prisma.interest.count({
      where: { receiverId: user.id, status: "PENDING" },
    }),
    prisma.match.count({
      where: {
        OR: [{ user1Id: user.id }, { user2Id: user.id }],
      },
    }),
    prisma.shortlist.count({
      where: { userId: user.id },
    }),
    prisma.message.count({
      where: {
        conversation: { participants: { some: { userId: user.id } } },
        senderId: { not: user.id },
        isRead: false,
      },
    }),
    prisma.interest.findMany({
      where: { receiverId: user.id, status: "PENDING" },
      include: {
        sender: {
          select: INTEREST_USER_SELECT,
        },
      },
      take: 3,
      orderBy: { createdAt: "desc" },
    }),
    prisma.profileUnlock.count({
      where: { userId: user.id },
    }),
    prisma.profileUnlock.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: {
        id: true,
        createdAt: true,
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
    }),
    prisma.packagePurchasePayment.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 15,
      select: {
        id: true,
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
      },
    }),
  ]);

  return {
    user,
    userAge: calculateAge(new Date(user.dateOfBirth)),
    receivedInterestsCount,
    mutualMatchesCount,
    shortlistsCount,
    unreadMessagesCount,
    creditSummary: {
      availableCredits: user.profileCreditsAvailable,
      totalCreditsPurchased: user.profileCreditsPurchased,
      profilesUnlockedCount,
    },
    unlockedProfiles,
    packagePaymentHistory: packagePaymentHistory.map((p) => ({
      ...p,
      screenshotUrl: `/api/payments/package-purchase/${p.id}/screenshot`,
    })),
    recentReceivedInterests: recentReceivedInterests.map((interest) => ({
      ...interest,
      senderAge: calculateAge(new Date(interest.sender.dateOfBirth)),
    })),
  };
}

export async function getInterestsPageData() {
  const session = await getSession();
  if (!session) return null;

  const [receivedInterests, sentInterests] = await Promise.all([
    prisma.interest.findMany({
      where: { receiverId: session.userId },
      include: {
        sender: {
          select: INTEREST_USER_SELECT,
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.interest.findMany({
      where: { senderId: session.userId },
      include: {
        receiver: {
          select: INTEREST_USER_SELECT,
        },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return { receivedInterests, sentInterests };
}

export async function getMatchesPageData() {
  const session = await getSession();
  if (!session) return null;

  const matches = await prisma.match.findMany({
    where: {
      OR: [{ user1Id: session.userId }, { user2Id: session.userId }],
    },
    include: {
      user1: {
        select: MATCH_USER_SELECT,
      },
      user2: {
        select: MATCH_USER_SELECT,
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return {
    currentUserId: session.userId,
    matches: matches.map((m) => {
      const partner = m.user1Id === session.userId ? m.user2 : m.user1;
      return {
        id: m.id,
        partner,
        age: calculateAge(new Date(partner.dateOfBirth)),
      };
    }),
  };
}

export async function getMessagesPageData() {
  const session = await getSession();
  if (!session) return null;

  const conversations = await prisma.conversation.findMany({
    where: {
      participants: { some: { userId: session.userId } },
    },
    include: {
      participants: {
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
              profile: {
                select: {
                  id: true,
                  district: true,
                  profession: true,
                  photos: {
                    select: SAFE_PHOTO_SELECT,
                    orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
                    take: 1,
                  },
                },
              },
            },
          },
        },
      },
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  return { currentUserId: session.userId, conversations };
}

export async function getNotificationsPageData() {
  const session = await getSession();
  if (!session) return null;

  const notifications = await prisma.notification.findMany({
    where: { userId: session.userId },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return { notifications };
}

export async function getSettingsPageData() {
  const session = await getSession();
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      email: true,
      fullName: true,
      phone: true,
      countryCode: true,
      role: true,
      status: true,
      isEmailVerified: true,
      profile: true,
      notificationPref: true,
    },
  });

  if (!user) return null;
  return { user };
}

export async function getShortlistPageData() {
  const session = await getSession();
  if (!session) return null;

  const [currentUser, shortlists, unlockedRecords] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.userId },
      select: { profileCreditsAvailable: true },
    }),
    prisma.shortlist.findMany({
      where: { userId: session.userId },
      select: {
        id: true,
        profile: {
          select: {
            id: true,
            userId: true,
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
      orderBy: { createdAt: "desc" },
    }),
    prisma.profileUnlock.findMany({
      where: { userId: session.userId },
      select: { targetProfileId: true },
    }),
  ]);

  const unlockedSet = new Set(unlockedRecords.map((u) => u.targetProfileId));

  return {
    currentUserId: session.userId,
    availableCredits: currentUser?.profileCreditsAvailable ?? 0,
    items: shortlists.map((s) => ({
      id: s.id,
      profile: s.profile,
      isUnlocked: unlockedSet.has(s.profile.id),
    })),
  };
}

export async function getCreditsCheckoutData(
  selectedPackageSlug?: string,
  resubmitId?: string
) {
  const session = await getSession();
  if (!session) return null;

  const [user, unlockedCount, payments, ledgerEntries] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        fullName: true,
        email: true,
        profileCreditsAvailable: true,
        profileCreditsPurchased: true,
      },
    }),
    prisma.profileUnlock.count({
      where: { userId: session.userId },
    }),
    prisma.packagePurchasePayment.findMany({
      where: { userId: session.userId },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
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
      },
    }),
    prisma.creditLedgerEntry.findMany({
      where: { userId: session.userId },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        entryType: true,
        delta: true,
        balanceAfter: true,
        description: true,
        createdAt: true,
      },
    }),
  ]);

  if (!user) return null;

  const serializedPayments = payments.map((p) => ({
    ...p,
    screenshotUrl: `/api/payments/package-purchase/${p.id}/screenshot`,
  }));

  const resubmitPayment = resubmitId
    ? serializedPayments.find((p) => p.id === resubmitId && p.status === "REJECTED") ||
      null
    : null;

  return {
    user,
    creditSummary: {
      availableCredits: user.profileCreditsAvailable,
      totalCreditsPurchased: user.profileCreditsPurchased,
      profilesUnlockedCount: unlockedCount,
    },
    selectedPackageSlug: selectedPackageSlug || null,
    resubmitPayment,
    payments: serializedPayments,
    ledgerEntries,
  };
}

export async function getUpgradePageData(selectedPlanSlug?: string) {
  const session = await getSession();
  if (!session) return null;

  const [plans, currentSubscription, recentPayments] = await Promise.all([
    prisma.subscriptionPlan.findMany({
      where: { isActive: true },
      orderBy: { price: "asc" },
    }),
    prisma.userSubscription.findUnique({
      where: { userId: session.userId },
      include: { plan: true },
    }),
    prisma.payment.findMany({
      where: { userId: session.userId },
      include: { plan: true },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

  return {
    session,
    plans,
    selectedPlanSlug: selectedPlanSlug || null,
    currentSubscription,
    recentPayments,
  };
}
