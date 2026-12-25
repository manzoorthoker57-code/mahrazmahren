import { prisma } from "@backend/lib/prisma";
import { getSession } from "@backend/lib/auth";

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

export interface HomeFeaturedProfile {
  id: string;
  userId: string;
  district: string;
  user: {
    id: string;
    fullName: string;
  };
}

export async function getHomePageData(): Promise<HomeFeaturedProfile[]> {
  const featuredProfiles = await prisma.matrimonialProfile.findMany({
    where: {
      profileStatus: "PUBLISHED",
      user: { status: "ACTIVE" },
    },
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
    take: 4,
    orderBy: { createdAt: "desc" },
  });

  return featuredProfiles;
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
