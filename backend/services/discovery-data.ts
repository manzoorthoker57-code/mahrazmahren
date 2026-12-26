import { prisma, SAFE_MEMBER_SELECT, SAFE_PHOTO_SELECT } from "@backend/lib/prisma";
import { calculateAge, getSession } from "@backend/lib/auth";
import { ADMIN_ROLES } from "@backend/lib/api-auth";
import { canViewerSeeProfilePhoto } from "@backend/lib/photo-security";
import { calculateCompatibility } from "@backend/lib/compatibility";

export interface DiscoverFilters {
  gender?: string;
  minAge?: string;
  maxAge?: string;
  district?: string;
  education?: string;
  profession?: string;
}

interface ProfessionMatchRule {
  keywords: readonly string[];
  employmentTypes?: readonly string[];
}

const PROFESSION_MATCH_RULES: Record<string, ProfessionMatchRule> = {
  "Government Employee": {
    keywords: ["government", "civil services", "gazetted", "officer", "ias", "kas"],
    employmentTypes: ["GOVERNMENT"],
  },
  "Private Sector Employee": {
    keywords: ["private sector", "corporate", "manager"],
    employmentTypes: ["PRIVATE_SECTOR"],
  },
  Doctor: {
    keywords: ["doctor", "physician", "surgeon", "orthodontist", "pediatrician", "mbbs", "md", "dentist"],
  },
  Engineer: {
    keywords: ["engineer", "architect"],
  },
  "Teacher / Professor": {
    keywords: ["teacher", "professor", "lecturer", "educator", "faculty"],
  },
  "Business Owner": {
    keywords: ["business", "owner", "entrepreneur", "export", "trader"],
    employmentTypes: ["BUSINESS"],
  },
  Lawyer: {
    keywords: ["lawyer", "advocate", "legal"],
  },
  Accountant: {
    keywords: ["accountant", "chartered", "ca", "finance", "auditor"],
  },
  "IT Professional": {
    keywords: ["it professional", "software", "tech", "developer", "data", "cloud"],
  },
  "Healthcare Professional": {
    keywords: ["healthcare", "doctor", "physician", "nursing", "nurse", "pharmacy", "pharmacist", "pediatrician", "orthodontist", "medical"],
  },
  "Banking Professional": {
    keywords: ["bank", "finance", "cfa"],
  },
  Entrepreneur: {
    keywords: ["entrepreneur", "founder", "startup", "business owner", "export"],
  },
  "Self Employed": {
    keywords: ["self employed", "self-employed", "freelance", "independent"],
    employmentTypes: ["BUSINESS"],
  },
  Student: {
    keywords: ["student", "scholar", "researcher", "phd"],
  },
};

function ruleToOrConditions(rule: ProfessionMatchRule, includeEmploymentTypes = true): Record<string, unknown>[] {
  const clauses: Record<string, unknown>[] = rule.keywords.map((kw) => ({
    profession: { contains: kw, mode: "insensitive" },
  }));
  if (includeEmploymentTypes && rule.employmentTypes?.length) {
    clauses.push({ employmentType: { in: [...rule.employmentTypes] } });
  }
  return clauses;
}

/**
 * Maps a Discover Profession dropdown selection to case-insensitive Prisma conditions
 * matching both explicit labels and existing profile profession/employment records.
 */
export function buildProfessionWhereFilter(rawProfession?: string): Record<string, unknown> | null {
  const trimmed = rawProfession?.trim();
  if (!trimmed || trimmed === "Any Profession") {
    return null;
  }

  if (trimmed === "Other") {
    const namedProfessionClauses = Object.values(PROFESSION_MATCH_RULES).flatMap((rule) =>
      ruleToOrConditions(rule, false)
    );
    return {
      OR: [
        { profession: { contains: "other", mode: "insensitive" } },
        { NOT: { OR: namedProfessionClauses } },
      ],
    };
  }

  const rule = PROFESSION_MATCH_RULES[trimmed];
  if (!rule) {
    return { profession: { contains: trimmed, mode: "insensitive" } };
  }

  return {
    OR: [
      { profession: { contains: trimmed, mode: "insensitive" } },
      ...ruleToOrConditions(rule, true),
    ],
  };
}

export interface DiscoverCardItem {
  profile: {
    id: string;
    userId: string;
    district: string;
    primaryPhotoUrl?: string | null;
    user: {
      id: string;
      fullName: string;
    };
  };
  isUnlocked: boolean;
  initialShortlisted: boolean;
}

export async function getDiscoverPageData(params: DiscoverFilters): Promise<{
  currentUserId: string | null;
  creditSummary: {
    availableCredits: number;
    totalCreditsPurchased: number;
  };
  items: DiscoverCardItem[];
}> {
  const session = await getSession();

  let userShortlistedIds = new Set<string>();
  let unlockedProfileIds = new Set<string>();
  const mutualPartnerUserIds = new Set<string>();
  let availableCredits = 0;
  let totalCreditsPurchased = 0;
  const excludedUserIds: string[] = [];

  if (session) {
    excludedUserIds.push(session.userId);
    const [currentUser, shortlists, blocks, unlockedRecords] =
      await Promise.all([
        prisma.user.findUnique({
          where: { id: session.userId },
          select: {
            profileCreditsAvailable: true,
            profileCreditsPurchased: true,
          },
        }),
        prisma.shortlist.findMany({
          where: { userId: session.userId },
          select: { profileId: true },
        }),
        prisma.block.findMany({
          where: {
            OR: [{ blockerId: session.userId }, { blockedId: session.userId }],
          },
          select: { blockerId: true, blockedId: true },
        }),
        prisma.profileUnlock.findMany({
          where: { userId: session.userId },
          select: { targetProfileId: true },
        }),
      ]);

    availableCredits = currentUser?.profileCreditsAvailable ?? 0;
    totalCreditsPurchased = currentUser?.profileCreditsPurchased ?? 0;
    userShortlistedIds = new Set(shortlists.map((s) => s.profileId));
    unlockedProfileIds = new Set(unlockedRecords.map((u) => u.targetProfileId));
    for (const block of blocks) {
      excludedUserIds.push(
        block.blockerId === session.userId ? block.blockedId : block.blockerId
      );
    }
  }

  const minAgeNum = params.minAge ? Number.parseInt(params.minAge, 10) : NaN;
  const maxAgeNum = params.maxAge ? Number.parseInt(params.maxAge, 10) : NaN;

  const dobRangeFilter: { gte?: Date; lte?: Date } = {};
  if (Number.isFinite(minAgeNum)) {
    const today = new Date();
    // Pad by +2 days to preserve exact local/UTC calculateAge parity while leveraging index range scan
    dobRangeFilter.lte = new Date(Date.UTC(today.getUTCFullYear() - minAgeNum, today.getUTCMonth(), today.getUTCDate() + 2));
  }
  if (Number.isFinite(maxAgeNum)) {
    const today = new Date();
    dobRangeFilter.gte = new Date(Date.UTC(today.getUTCFullYear() - maxAgeNum - 1, today.getUTCMonth(), today.getUTCDate() - 2));
  }

  const whereClause: any = {
    profileStatus: "PUBLISHED",
    user: {
      status: "ACTIVE",
      ...(params.gender ? { gender: params.gender } : {}),
      ...(dobRangeFilter.gte || dobRangeFilter.lte ? { dateOfBirth: dobRangeFilter } : {}),
    },
  };

  if (excludedUserIds.length > 0) {
    whereClause.userId = { notIn: excludedUserIds };
  }

  if (params.district && params.district !== "" && params.district !== "Other") {
    whereClause.district = params.district;
  }

  if (params.education && params.education !== "") {
    whereClause.highestEducation = { contains: params.education, mode: "insensitive" };
  }

  const professionFilter = buildProfessionWhereFilter(params.profession);
  if (professionFilter) {
    whereClause.AND = [...(whereClause.AND || []), professionFilter];
  }

  // Only select minimal DB fields needed for age filtering and basic public card (Name + District).
  // All private profile details remain stripped from server responses before profile unlock.
  // Never join ProfilePhoto for locked profiles; only unlocked cards may show approved photos.
  const isAdmin = Boolean(
    session && (ADMIN_ROLES as readonly string[]).includes(session.role)
  );
  const unlockedIdList = Array.from(unlockedProfileIds);

  const photoOrClauses: Array<Record<string, unknown>> = [
    {
      isPrimary: true,
      profile: {
        photoVisibility: "EVERYONE",
        profileStatus: "PUBLISHED",
      },
    },
  ];
  if (isAdmin) {
    photoOrClauses.push({});
  } else {
    if (unlockedIdList.length > 0) {
      photoOrClauses.push({ profileId: { in: unlockedIdList } });
    }
    if (session) {
      photoOrClauses.push({ profile: { userId: session.userId } });
    }
  }

  const [profiles, authorizedPhotos, unlockedMatches, unlockedAcceptedInterests] = await Promise.all([
    prisma.matrimonialProfile.findMany({
      where: whereClause,
      select: {
        id: true,
        userId: true,
        district: true,
        photoVisibility: true,
        user: {
          select: {
            id: true,
            fullName: true,
            dateOfBirth: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.profilePhoto.findMany({
      where: {
        isApproved: true,
        OR: photoOrClauses,
      },
      select: { profileId: true, url: true, isPrimary: true },
      orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
    }),
    session && unlockedIdList.length > 0
      ? prisma.match.findMany({
          where: {
            OR: [{ user1Id: session.userId }, { user2Id: session.userId }],
          },
          select: { user1Id: true, user2Id: true },
        })
      : Promise.resolve([]),
    session && unlockedIdList.length > 0
      ? prisma.interest.findMany({
          where: {
            status: "ACCEPTED",
            OR: [{ senderId: session.userId }, { receiverId: session.userId }],
          },
          select: { senderId: true, receiverId: true },
        })
      : Promise.resolve([]),
  ]);

  if (session) {
    for (const m of unlockedMatches) {
      mutualPartnerUserIds.add(m.user1Id === session.userId ? m.user2Id : m.user1Id);
    }
    for (const intr of unlockedAcceptedInterests) {
      mutualPartnerUserIds.add(intr.senderId === session.userId ? intr.receiverId : intr.senderId);
    }
  }

  const primaryPhotoByProfile = new Map<string, { url: string; isPrimary: boolean }>();
  for (const photo of authorizedPhotos) {
    if (!primaryPhotoByProfile.has(photo.profileId)) {
      primaryPhotoByProfile.set(photo.profileId, {
        url: photo.url,
        isPrimary: photo.isPrimary,
      });
    }
  }

  const basicItems = profiles
    .filter((p) => {
      if (!Number.isFinite(minAgeNum) && !Number.isFinite(maxAgeNum)) {
        return true;
      }
      const age = calculateAge(new Date(p.user.dateOfBirth));
      if (Number.isFinite(minAgeNum) && age < minAgeNum) return false;
      if (Number.isFinite(maxAgeNum) && age > maxAgeNum) return false;
      return true;
    })
    .map((p) => {
      const isUnlocked = unlockedProfileIds.has(p.id);
      const isSelf = session?.userId === p.userId;
      const isMutual = mutualPartnerUserIds.has(p.userId);
      const matchedPhoto = primaryPhotoByProfile.get(p.id);
      const canShowPhoto = canViewerSeeProfilePhoto({
        isSelf,
        isAdmin,
        isBlocked: false,
        isUnlocked,
        isMutual,
        photoVisibility: p.photoVisibility,
        isPrimaryPhoto: matchedPhoto?.isPrimary ?? false,
      });

      return {
        profile: {
          id: p.id,
          userId: p.userId,
          district: p.district,
          primaryPhotoUrl: canShowPhoto ? matchedPhoto?.url || null : null,
          user: {
            id: p.user.id,
            fullName: p.user.fullName,
          },
        },
        isUnlocked,
        initialShortlisted: userShortlistedIds.has(p.id),
      };
    });

  return {
    currentUserId: session?.userId || null,
    creditSummary: {
      availableCredits,
      totalCreditsPurchased,
    },
    items: basicItems,
  };
}

export async function getProfileDetailPageData(id: string) {
  const session = await getSession();

  const profileHeader = await prisma.matrimonialProfile.findUnique({
    where: { id },
    select: {
      id: true,
      userId: true,
      district: true,
      profileStatus: true,
      user: {
        select: {
          id: true,
          fullName: true,
          status: true,
        },
      },
    },
  });

  if (!profileHeader) {
    return null;
  }

  const isOwnProfile = session?.userId === profileHeader.userId;
  const isAdmin =
    session?.role === "ADMIN" ||
    session?.role === "SUPER_ADMIN" ||
    session?.role === "MODERATOR";

  if (!isOwnProfile && !isAdmin) {
    if (
      profileHeader.user.status !== "ACTIVE" ||
      profileHeader.profileStatus !== "PUBLISHED"
    ) {
      return null;
    }
  }

  const [blocked, viewerWallet, unlockRecord, latestPurchaseRecord] =
    session && !isOwnProfile
      ? await Promise.all([
          prisma.block.findFirst({
            where: {
              OR: [
                { blockerId: session.userId, blockedId: profileHeader.userId },
                { blockerId: profileHeader.userId, blockedId: session.userId },
              ],
            },
            select: { id: true },
          }),
          !isAdmin
            ? prisma.user.findUnique({
                where: { id: session.userId },
                select: {
                  profileCreditsAvailable: true,
                  profileCreditsPurchased: true,
                },
              })
            : Promise.resolve(null),
          !isAdmin
            ? prisma.profileUnlock.findUnique({
                where: {
                  userId_targetProfileId: {
                    userId: session.userId,
                    targetProfileId: profileHeader.id,
                  },
                },
                select: { id: true, createdAt: true },
              })
            : Promise.resolve(null),
          !isAdmin
            ? prisma.packagePurchasePayment.findFirst({
                where: { userId: session.userId },
                orderBy: { createdAt: "desc" },
                select: {
                  id: true,
                  packageSlug: true,
                  packageName: true,
                  amount: true,
                  currency: true,
                  creditsRequested: true,
                  paymentMethod: true,
                  recipientName: true,
                  transactionReference: true,
                  screenshotMimeType: true,
                  screenshotFileName: true,
                  status: true,
                  rejectionReason: true,
                  reviewedAt: true,
                  createdAt: true,
                  updatedAt: true,
                },
              })
            : Promise.resolve(null),
        ])
      : [null, null, null, null];

  if (blocked) {
    return null;
  }

  const latestPayment = latestPurchaseRecord
    ? {
        ...latestPurchaseRecord,
        screenshotUrl: `/api/payments/package-purchase/${latestPurchaseRecord.id}/screenshot`,
      }
    : null;

  const accessGranted = isOwnProfile || isAdmin || Boolean(unlockRecord);

  if (!accessGranted) {
    return {
      accessGranted: false as const,
      isAuthenticated: Boolean(session),
      isOwnProfile: false as const,
      isAdmin: false as const,
      availableCredits: viewerWallet?.profileCreditsAvailable ?? 0,
      totalCreditsPurchased: viewerWallet?.profileCreditsPurchased ?? 0,
      basicProfile: {
        id: profileHeader.id,
        userId: profileHeader.userId,
        fullName: profileHeader.user.fullName,
        district: profileHeader.district,
      },
      latestPayment,
    };
  }

  const profile = await prisma.matrimonialProfile.findUnique({
    where: { id },
    include: {
      user: {
        select: {
          id: true,
          fullName: true,
          dateOfBirth: true,
          gender: true,
          currentCountry: true,
          email: true,
          phone: true,
          countryCode: true,
          status: true,
          isEmailVerified: true,
        },
      },
      photos: {
        where: { isApproved: true },
        select: SAFE_PHOTO_SELECT,
        orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
      },
      partnerPreference: true,
    },
  });

  if (!profile) {
    return null;
  }

  if (!isOwnProfile) {
    await prisma.matrimonialProfile.update({
      where: { id: profile.id },
      data: { viewsCount: { increment: 1 } },
    });
  }

  let isMutualMatch = false;
  let currentUserProfile = null;
  let hasShortlisted = false;
  let interestSummary: {
    id: string;
    status: string;
    direction: "SENT" | "RECEIVED";
  } | null = null;

  if (session) {
    const [ownProfile, match, shortlist, sentInterest, receivedInterest] = await Promise.all([
      prisma.matrimonialProfile.findUnique({
        where: { userId: session.userId },
        include: {
          user: { select: SAFE_MEMBER_SELECT },
          partnerPreference: true,
        },
      }),
      prisma.match.findFirst({
        where: {
          OR: [
            { user1Id: session.userId, user2Id: profile.userId },
            { user1Id: profile.userId, user2Id: session.userId },
          ],
        },
      }),
      prisma.shortlist.findUnique({
        where: {
          userId_profileId: {
            userId: session.userId,
            profileId: profile.id,
          },
        },
        select: { id: true },
      }),
      prisma.interest.findUnique({
        where: {
          senderId_receiverId: {
            senderId: session.userId,
            receiverId: profile.userId,
          },
        },
        select: { id: true, status: true },
      }),
      prisma.interest.findUnique({
        where: {
          senderId_receiverId: {
            senderId: profile.userId,
            receiverId: session.userId,
          },
        },
        select: { id: true, status: true },
      }),
    ]);

    currentUserProfile = ownProfile;
    isMutualMatch = Boolean(match);
    hasShortlisted = Boolean(shortlist);

    if (sentInterest) {
      interestSummary = { id: sentInterest.id, status: sentInterest.status, direction: "SENT" };
    } else if (receivedInterest) {
      interestSummary = {
        id: receivedInterest.id,
        status: receivedInterest.status,
        direction: "RECEIVED",
      };
    }
  }

  const age = calculateAge(new Date(profile.user.dateOfBirth));
  const compatibility = currentUserProfile
    ? calculateCompatibility(currentUserProfile, profile)
    : null;
  const canViewClearPhotos =
    isOwnProfile ||
    isAdmin ||
    isMutualMatch ||
    profile.photoVisibility === "ALL_MEMBERS" ||
    profile.photoVisibility === "EVERYONE";

  const sanitizedProfile = canViewClearPhotos
    ? profile
    : {
        ...profile,
        photos: [],
      };

  return {
    accessGranted: true as const,
    profile: sanitizedProfile,
    photoPrivacyRestricted: !canViewClearPhotos,
    age,
    isMutualMatch,
    compatibility,
    isAuthenticated: Boolean(session),
    isOwnProfile,
    isAdmin,
    hasApprovedUnlock: Boolean(unlockRecord),
    hasShortlisted,
    interestSummary,
    availableCredits: viewerWallet?.profileCreditsAvailable ?? 0,
  };
}
