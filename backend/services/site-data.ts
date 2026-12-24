import { prisma, SAFE_MEMBER_SELECT } from "@backend/lib/prisma";
import { calculateAge, getSession } from "@backend/lib/auth";

export async function getLayoutUserNavData() {
  const session = await getSession();
  if (!session) return null;

  const [unreadMessages, unreadNotifications] = await Promise.all([
    prisma.message.count({
      where: {
        conversation: {
          participants: { some: { userId: session.userId } },
        },
        senderId: { not: session.userId },
        isRead: false,
      },
    }),
    prisma.notification.count({
      where: {
        userId: session.userId,
        isRead: false,
      },
    }),
  ]);

  return {
    id: session.userId,
    fullName: session.fullName,
    role: session.role,
    unreadMessages,
    unreadNotifications,
  };
}

export async function getHomePageData() {
  const featuredProfiles = await prisma.matrimonialProfile.findMany({
    where: {
      profileStatus: "PUBLISHED",
      user: { status: "ACTIVE" },
    },
    include: {
      user: { select: SAFE_MEMBER_SELECT },
      photos: { where: { isPrimary: true } },
    },
    take: 4,
    orderBy: { createdAt: "desc" },
  });

  return featuredProfiles.map((p) => ({
    ...p,
    computedAge: calculateAge(new Date(p.user.dateOfBirth)),
  }));
}

export async function getPricingPageData() {
  const [session, plans] = await Promise.all([
    getSession(),
    prisma.subscriptionPlan.findMany({
      where: { isActive: true },
      orderBy: { price: "asc" },
    }),
  ]);

  return { session, plans };
}
