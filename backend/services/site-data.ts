import { cache } from "react";
import { prisma } from "@backend/lib/prisma";
import { getSession } from "@backend/lib/auth";
import { ADMIN_ROLES } from "@backend/lib/api-auth";
import { canViewerSeeProfilePhoto } from "@backend/lib/photo-security";

const requestCache =
  typeof cache === "function"
    ? cache
    : <T extends (...args: never[]) => unknown>(fn: T): T => fn;

export const getLayoutUserNavData = requestCache(async () => {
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
});

export interface HomeFeaturedProfile {
  id: string;
  userId: string;
  district: string;
  primaryPhotoUrl: string | null;
  photoLocked: boolean;
  user: {
    id: string;
    fullName: string;
    gender: string;
  };
}

export interface HomeViewerContext {
  userId: string;
  role: string;
}

/**
 * Resolves featured Home Page profiles with each card's primary uploaded photo
 * strictly gated by ownership, admin role, mutual match, paid unlock, and photoVisibility.
 */
export async function getHomePageDataForViewer(
  viewer: HomeViewerContext | null
): Promise<HomeFeaturedProfile[]> {
  const viewerId = viewer?.userId || null;
  const isAdmin = Boolean(
    viewer && (ADMIN_ROLES as readonly string[]).includes(viewer.role)
  );

  const [featuredProfiles, unlockedRecords, matches, acceptedInterests, blocks] =
    await Promise.all([
      prisma.matrimonialProfile.findMany({
        where: {
          profileStatus: "PUBLISHED",
          user: { status: "ACTIVE" },
        },
        select: {
          id: true,
          userId: true,
          district: true,
          photoVisibility: true,
          user: {
            select: {
              id: true,
              fullName: true,
              gender: true,
            },
          },
        },
        take: 4,
        orderBy: { createdAt: "desc" },
      }),
      viewerId && !isAdmin
        ? prisma.profileUnlock.findMany({
            where: { userId: viewerId },
            select: { targetProfileId: true },
          })
        : Promise.resolve([]),
      viewerId && !isAdmin
        ? prisma.match.findMany({
            where: {
              OR: [{ user1Id: viewerId }, { user2Id: viewerId }],
            },
            select: { user1Id: true, user2Id: true },
          })
        : Promise.resolve([]),
      viewerId && !isAdmin
        ? prisma.interest.findMany({
            where: {
              status: "ACCEPTED",
              OR: [{ senderId: viewerId }, { receiverId: viewerId }],
            },
            select: { senderId: true, receiverId: true },
          })
        : Promise.resolve([]),
      viewerId
        ? prisma.block.findMany({
            where: {
              OR: [{ blockerId: viewerId }, { blockedId: viewerId }],
            },
            select: { blockerId: true, blockedId: true },
          })
        : Promise.resolve([]),
    ]);

  const unlockedSet = new Set(unlockedRecords.map((u) => u.targetProfileId));
  const mutualSet = new Set<string>();
  for (const m of matches) {
    mutualSet.add(m.user1Id === viewerId ? m.user2Id : m.user1Id);
  }
  for (const intr of acceptedInterests) {
    mutualSet.add(intr.senderId === viewerId ? intr.receiverId : intr.senderId);
  }
  const blockedSet = new Set<string>();
  for (const b of blocks) {
    blockedSet.add(b.blockerId === viewerId ? b.blockedId : b.blockerId);
  }

  const authorizedProfileIds: string[] = [];
  const privilegedProfileIds = new Set<string>();
  const permissionByProfileId = new Map<string, boolean>();

  for (const profile of featuredProfiles) {
    const isSelf = viewerId === profile.userId;
    const isUnlocked = unlockedSet.has(profile.id);
    const isMutual = mutualSet.has(profile.userId);
    const isBlocked = blockedSet.has(profile.userId);

    const canViewPhoto = canViewerSeeProfilePhoto({
      isSelf,
      isAdmin,
      isBlocked,
      isUnlocked,
      isMutual,
      photoVisibility: profile.photoVisibility,
      isPrimaryPhoto: true,
    });
    permissionByProfileId.set(profile.id, canViewPhoto);
    if (canViewPhoto) {
      authorizedProfileIds.push(profile.id);
      if (isSelf || isAdmin || isUnlocked || isMutual) {
        privilegedProfileIds.add(profile.id);
      }
    }
  }

  const approvedPhotos =
    authorizedProfileIds.length > 0
      ? await prisma.profilePhoto.findMany({
          where: {
            profileId: { in: authorizedProfileIds },
            isApproved: true,
          },
          orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
          select: {
            profileId: true,
            url: true,
            isPrimary: true,
          },
        })
      : [];

  const primaryPhotoByProfileId = new Map<string, string>();
  for (const photo of approvedPhotos) {
    if (primaryPhotoByProfileId.has(photo.profileId)) continue;
    // Public EVERYONE visitors only ever receive explicit primary photos, never secondary private photos
    if (privilegedProfileIds.has(photo.profileId) || photo.isPrimary) {
      primaryPhotoByProfileId.set(photo.profileId, photo.url);
    }
  }

  return featuredProfiles.map((p) => {
    const canViewPhoto = permissionByProfileId.get(p.id) ?? false;
    return {
      id: p.id,
      userId: p.userId,
      district: p.district,
      primaryPhotoUrl: canViewPhoto ? primaryPhotoByProfileId.get(p.id) || null : null,
      photoLocked: !canViewPhoto,
      user: {
        id: p.user.id,
        fullName: p.user.fullName,
        gender: p.user.gender,
      },
    };
  });
}

export async function getHomePageData(): Promise<HomeFeaturedProfile[]> {
  const session = await getSession();
  return getHomePageDataForViewer(
    session ? { userId: session.userId, role: session.role } : null
  );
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
