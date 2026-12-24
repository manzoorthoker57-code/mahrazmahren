import { prisma, SAFE_MEMBER_SELECT } from "@backend/lib/prisma";
import { calculateAge, getSession } from "@backend/lib/auth";
import { calculateCompatibility } from "@backend/lib/compatibility";

const INTEREST_USER_SELECT = {
  ...SAFE_MEMBER_SELECT,
  profile: {
    include: { photos: { where: { isPrimary: true } } },
  },
} as const;

const MATCH_USER_SELECT = {
  ...SAFE_MEMBER_SELECT,
  email: true,
  phone: true,
  countryCode: true,
  profile: {
    include: { photos: { where: { isPrimary: true } } },
  },
} as const;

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
      profile: {
        include: {
          photos: true,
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
  ]);

  return {
    user,
    userAge: calculateAge(new Date(user.dateOfBirth)),
    receivedInterestsCount,
    mutualMatchesCount,
    shortlistsCount,
    unreadMessagesCount,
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
                  photos: { where: { isPrimary: true } },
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

  const [currentUserProfile, shortlists] = await Promise.all([
    prisma.matrimonialProfile.findUnique({
      where: { userId: session.userId },
      include: {
        user: { select: SAFE_MEMBER_SELECT },
        partnerPreference: true,
      },
    }),
    prisma.shortlist.findMany({
      where: { userId: session.userId },
      include: {
        profile: {
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                dateOfBirth: true,
                gender: true,
                currentCountry: true,
              },
            },
            photos: { where: { isApproved: true } },
            partnerPreference: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return {
    currentUserId: session.userId,
    items: shortlists.map((s) => ({
      id: s.id,
      profile: s.profile,
      compatibility: currentUserProfile ? calculateCompatibility(currentUserProfile, s.profile) : undefined,
    })),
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
