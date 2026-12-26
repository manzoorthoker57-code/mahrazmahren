import crypto from "crypto";
import { z } from "zod";
import { prisma, SAFE_PHOTO_SELECT } from "@backend/lib/prisma";
import { calculateAge } from "@backend/lib/auth";
import {
  COUNTRY_CODE_REGEX,
  NAME_REGEX,
  PHONE_DIGITS_REGEX,
  parseStrictUtcDate,
} from "@backend/lib/register-handler";

export class AdminUserError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export const adminUserEditSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters.")
      .max(100, "Full name cannot exceed 100 characters.")
      .regex(NAME_REGEX, "Full name contains unsupported characters."),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .max(254, "Email address is too long.")
      .email("Please enter a valid email address."),
    countryCode: z
      .string()
      .trim()
      .refine((val) => COUNTRY_CODE_REGEX.test(val), {
        message: "Invalid country dialing code (e.g. +91).",
      })
      .default("+91"),
    phone: z
      .union([z.string(), z.null(), z.undefined()])
      .transform((val) => {
        if (val === null || val === undefined) return null;
        const cleaned = val.trim().replace(/[\s-]/g, "");
        return cleaned.length === 0 ? null : cleaned;
      })
      .refine((val) => val === null || PHONE_DIGITS_REGEX.test(val), {
        message: "Mobile number must contain 7 to 15 digits.",
      }),
    gender: z.enum(["MALE", "FEMALE"]),
    dateOfBirth: z
      .string()
      .trim()
      .refine((val) => {
        const parsed = parseStrictUtcDate(val);
        if (!parsed) return false;
        const age = calculateAge(parsed);
        return age >= 18 && age <= 100;
      }, "User must be at least 18 years old with a valid YYYY-MM-DD date of birth."),
    status: z.enum([
      "ACTIVE",
      "PENDING_APPROVAL",
      "SUSPENDED",
      "REJECTED",
      "DEACTIVATED",
      "DELETION_REQUESTED",
    ]),
    isVerified: z.boolean(),
    isEmailVerified: z.boolean().optional(),
    district: z.string().trim().min(2, "District is required.").max(100),
    highestEducation: z.string().trim().min(2, "Education is required.").max(150),
    profession: z.string().trim().min(2, "Profession is required.").max(150),
    maritalStatus: z
      .enum(["NEVER_MARRIED", "DIVORCED", "WIDOWED", "AWAITING_DIVORCE"])
      .optional(),
    height: z.coerce.number().int().min(100).max(250).optional(),
    profileStatus: z
      .enum(["DRAFT", "PENDING_REVIEW", "PUBLISHED", "REJECTED", "SUSPENDED"])
      .optional(),
    headline: z.string().trim().max(200).optional().nullable(),
    familyType: z.string().trim().max(50).optional().nullable(),
    fathersName: z.string().trim().max(100).optional().nullable(),
    mothersName: z.string().trim().max(100).optional().nullable(),
    fathersOccupation: z.string().trim().max(200).optional().nullable(),
    mothersOccupation: z.string().trim().max(200).optional().nullable(),
    siblingsDetails: z.string().trim().max(500).optional().nullable(),
  })
  .strict();

export type AdminUserEditInput = z.infer<typeof adminUserEditSchema>;

/** Fetches comprehensive administrative details for one user without exposing credentials or raw blobs. */
export async function getAdminUserDetails(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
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
      isPhoneVerified: true,
      profileCreditsAvailable: true,
      profileCreditsPurchased: true,
      lastLoginAt: true,
      createdAt: true,
      updatedAt: true,
      profile: {
        select: {
          id: true,
          profileCreatedBy: true,
          headline: true,
          bio: true,
          maritalStatus: true,
          height: true,
          physicalStatus: true,
          district: true,
          highestEducation: true,
          institution: true,
          educationDetails: true,
          profession: true,
          employmentType: true,
          employer: true,
          annualIncome: true,
          incomePrivate: true,
          familyType: true,
          fathersName: true,
          mothersName: true,
          fathersOccupation: true,
          mothersOccupation: true,
          siblingsDetails: true,
          isVerified: true,
          verifiedAt: true,
          profileStatus: true,
          photoVisibility: true,
          contactVisibility: true,
          completionPercentage: true,
          viewsCount: true,
          createdAt: true,
          updatedAt: true,
          photos: {
            select: SAFE_PHOTO_SELECT,
            orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
          },
          partnerPreference: {
            select: {
              id: true,
              minAge: true,
              maxAge: true,
              minHeight: true,
              maxHeight: true,
              maritalStatus: true,
              districts: true,
              preferredVillage: true,
              education: true,
              profession: true,
              languages: true,
            },
          },
        },
      },
      profileUnlocks: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          creditsUsed: true,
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
      },
      packagePurchasesSubmitted: {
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
          reviewedBy: {
            select: { fullName: true, email: true },
          },
        },
      },
      subscription: {
        include: { plan: true },
      },
    },
  });

  if (!user) return null;

  const auditLogs = await prisma.adminAuditLog.findMany({
    where: {
      OR: [
        { targetResource: user.id },
        ...(user.profile ? [{ targetResource: user.profile.id }] : []),
      ],
    },
    include: {
      admin: { select: { fullName: true, email: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 25,
  });

  return {
    ...user,
    age: calculateAge(new Date(user.dateOfBirth)),
    packagePurchasesSubmitted: user.packagePurchasesSubmitted.map((p) => ({
      ...p,
      screenshotUrl: `/api/payments/package-purchase/${p.id}/screenshot`,
    })),
    auditLogs,
  };
}

/** Validates uniqueness, updates user & profile safely in a transaction, and writes an Audit Log entry. */
export async function editAdminUser({
  targetUserId,
  adminId,
  adminRole,
  adminName,
  ip,
  data,
}: {
  targetUserId: string;
  adminId: string;
  adminRole: string;
  adminName: string;
  ip: string;
  data: AdminUserEditInput;
}) {
  const existing = await prisma.user.findUnique({
    where: { id: targetUserId },
    include: { profile: true },
  });

  if (!existing) {
    throw new AdminUserError("User not found.", 404);
  }

  if (existing.role === "SUPER_ADMIN" && adminRole !== "SUPER_ADMIN") {
    throw new AdminUserError(
      "Forbidden. Only a Super Admin can edit a Super Admin account.",
      403
    );
  }

  if (targetUserId === adminId && data.status !== "ACTIVE") {
    throw new AdminUserError(
      "You cannot suspend, reject, or deactivate your own administrative account.",
      400
    );
  }

  const emailClash = await prisma.user.findFirst({
    where: {
      email: data.email,
      id: { not: targetUserId },
    },
    select: { id: true },
  });
  if (emailClash) {
    throw new AdminUserError(
      "This email address is already registered to another account.",
      409
    );
  }

  if (data.phone) {
    const phoneClash = await prisma.user.findFirst({
      where: {
        phone: data.phone,
        id: { not: targetUserId },
      },
      select: { id: true },
    });
    if (phoneClash) {
      throw new AdminUserError(
        "This mobile number is already registered to another account.",
        409
      );
    }
  }

  const parsedDob = parseStrictUtcDate(data.dateOfBirth);
  if (!parsedDob) {
    throw new AdminUserError("Invalid Date of Birth provided.", 400);
  }

  const modifiedFields: string[] = [];
  const checkDiff = (label: string, prevVal: unknown, nextVal: unknown) => {
    const norm = (v: unknown) => (v === null || v === undefined ? "" : String(v).trim());
    if (norm(prevVal) !== norm(nextVal)) {
      modifiedFields.push(label);
    }
  };

  checkDiff("fullName", existing.fullName, data.fullName);
  checkDiff("email", existing.email, data.email);
  checkDiff("countryCode", existing.countryCode, data.countryCode);
  checkDiff("phone", existing.phone, data.phone);
  checkDiff("gender", existing.gender, data.gender);
  checkDiff(
    "dateOfBirth",
    new Date(existing.dateOfBirth).toISOString().slice(0, 10),
    data.dateOfBirth
  );
  checkDiff("status", existing.status, data.status);
  if (data.isEmailVerified !== undefined) {
    checkDiff("isEmailVerified", existing.isEmailVerified, data.isEmailVerified);
  }

  const prevProfile = existing.profile;
  checkDiff("district", prevProfile?.district, data.district);
  checkDiff("highestEducation", prevProfile?.highestEducation, data.highestEducation);
  checkDiff("profession", prevProfile?.profession, data.profession);
  checkDiff("isVerified", Boolean(prevProfile?.isVerified), data.isVerified);
  if (data.maritalStatus !== undefined) {
    checkDiff("maritalStatus", prevProfile?.maritalStatus, data.maritalStatus);
  }
  if (data.height !== undefined) {
    checkDiff("height", prevProfile?.height, data.height);
  }
  if (data.profileStatus !== undefined) {
    checkDiff("profileStatus", prevProfile?.profileStatus, data.profileStatus);
  }
  if (data.headline !== undefined) {
    checkDiff("headline", prevProfile?.headline, data.headline);
  }
  if (data.familyType !== undefined) {
    checkDiff("familyType", prevProfile?.familyType, data.familyType);
  }
  if (data.fathersName !== undefined) {
    checkDiff("fathersName", prevProfile?.fathersName, data.fathersName);
  }
  if (data.mothersName !== undefined) {
    checkDiff("mothersName", prevProfile?.mothersName, data.mothersName);
  }
  if (data.fathersOccupation !== undefined) {
    checkDiff("fathersOccupation", prevProfile?.fathersOccupation, data.fathersOccupation);
  }
  if (data.mothersOccupation !== undefined) {
    checkDiff("mothersOccupation", prevProfile?.mothersOccupation, data.mothersOccupation);
  }
  if (data.siblingsDetails !== undefined) {
    checkDiff("siblingsDetails", prevProfile?.siblingsDetails, data.siblingsDetails);
  }

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: targetUserId },
      data: {
        fullName: data.fullName,
        email: data.email,
        countryCode: data.countryCode,
        phone: data.phone,
        gender: data.gender,
        dateOfBirth: parsedDob,
        status: data.status,
        ...(data.isEmailVerified !== undefined
          ? { isEmailVerified: data.isEmailVerified }
          : data.status === "ACTIVE" && existing.status === "PENDING_APPROVAL"
            ? { isEmailVerified: true }
            : {}),
      },
    });

    if (data.status !== "ACTIVE") {
      await tx.session.deleteMany({ where: { userId: targetUserId } });
    }

    const nextVerifiedAt = data.isVerified
      ? prevProfile?.verifiedAt || new Date()
      : null;

    await tx.matrimonialProfile.upsert({
      where: { userId: targetUserId },
      create: {
        userId: targetUserId,
        district: data.district,
        highestEducation: data.highestEducation,
        profession: data.profession,
        maritalStatus: data.maritalStatus || "NEVER_MARRIED",
        height: data.height || (data.gender === "MALE" ? 175 : 162),
        headline: data.headline || "Looking for a compatible partner",
        familyType: data.familyType || "NUCLEAR",
        fathersName: data.fathersName || "",
        mothersName: data.mothersName || "",
        fathersOccupation: data.fathersOccupation || "",
        mothersOccupation: data.mothersOccupation || "",
        siblingsDetails: data.siblingsDetails || "",
        isVerified: data.isVerified,
        verifiedAt: nextVerifiedAt,
        profileStatus:
          data.profileStatus || (data.status === "ACTIVE" ? "PUBLISHED" : "PENDING_REVIEW"),
      },
      update: {
        district: data.district,
        highestEducation: data.highestEducation,
        profession: data.profession,
        isVerified: data.isVerified,
        verifiedAt: nextVerifiedAt,
        ...(data.maritalStatus !== undefined ? { maritalStatus: data.maritalStatus } : {}),
        ...(data.height !== undefined ? { height: data.height } : {}),
        ...(data.profileStatus !== undefined ? { profileStatus: data.profileStatus } : {}),
        ...(data.headline !== undefined ? { headline: data.headline ?? "" } : {}),
        ...(data.familyType !== undefined && data.familyType
          ? { familyType: data.familyType }
          : {}),
        ...(data.fathersName !== undefined ? { fathersName: data.fathersName ?? "" } : {}),
        ...(data.mothersName !== undefined ? { mothersName: data.mothersName ?? "" } : {}),
        ...(data.fathersOccupation !== undefined
          ? { fathersOccupation: data.fathersOccupation ?? "" }
          : {}),
        ...(data.mothersOccupation !== undefined
          ? { mothersOccupation: data.mothersOccupation ?? "" }
          : {}),
        ...(data.siblingsDetails !== undefined
          ? { siblingsDetails: data.siblingsDetails ?? "" }
          : {}),
      },
    });

    await tx.adminAuditLog.create({
      data: {
        adminId,
        action: "USER_DETAILS_UPDATED",
        targetResource: targetUserId,
        ipAddress: ip,
        details:
          modifiedFields.length > 0
            ? `Admin ${adminName} updated [${modifiedFields.join(", ")}] for user ${data.fullName} (${data.email})`
            : `Admin ${adminName} saved user ${data.fullName} (${data.email}) with no changed values`,
      },
    });
  });

  const updatedDetails = await getAdminUserDetails(targetUserId);
  return {
    user: updatedDetails,
    modifiedFields,
  };
}

/**
 * Safely removes or retention-archives a user account inside a transaction:
 * - Blocks self-deletion and Super Admin deletion.
 * - Revokes sessions, removes uploaded profile photos & ephemeral tokens.
 * - Hard-deletes when zero financial/credit records exist; otherwise switches
 *   to DELETION_REQUESTED with unusable credential hash so financial audit rows stay intact.
 */
export async function deleteAdminUser({
  targetUserId,
  adminId,
  adminRole,
  adminName,
  ip,
}: {
  targetUserId: string;
  adminId: string;
  adminRole: string;
  adminName: string;
  ip: string;
}) {
  if (targetUserId === adminId) {
    throw new AdminUserError(
      "Security policy: you cannot delete your own administrator account.",
      400
    );
  }

  const targetUser = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: {
      id: true,
      fullName: true,
      email: true,
      role: true,
      status: true,
      profile: {
        select: { id: true },
      },
      _count: {
        select: {
          packagePurchasesSubmitted: true,
          creditLedgerEntries: true,
          payments: true,
        },
      },
    },
  });

  if (!targetUser) {
    throw new AdminUserError("User account not found.", 404);
  }

  if (targetUser.role === "SUPER_ADMIN") {
    throw new AdminUserError(
      "Protected account: the primary Super Admin account cannot be deleted.",
      403
    );
  }

  if (
    (targetUser.role === "ADMIN" || targetUser.role === "MODERATOR") &&
    adminRole !== "SUPER_ADMIN"
  ) {
    throw new AdminUserError(
      "Forbidden. Only a Super Admin can delete administrative or moderator accounts.",
      403
    );
  }

  const financialRecordCount =
    targetUser._count.packagePurchasesSubmitted +
    targetUser._count.creditLedgerEntries +
    targetUser._count.payments;

  const hasFinancialAuditRecords = financialRecordCount > 0;

  await prisma.$transaction(async (tx) => {
    await tx.session.deleteMany({ where: { userId: targetUserId } });
    await tx.photoUploadChunk.deleteMany({ where: { userId: targetUserId } });
    await tx.passwordResetToken.deleteMany({ where: { email: targetUser.email } });
    await tx.verificationToken.deleteMany({ where: { identifier: targetUser.email } });

    if (targetUser.profile) {
      await tx.profilePhoto.deleteMany({
        where: { profileId: targetUser.profile.id },
      });
    }

    if (!hasFinancialAuditRecords) {
      await tx.user.delete({ where: { id: targetUserId } });

      await tx.adminAuditLog.create({
        data: {
          adminId,
          action: "USER_ACCOUNT_DELETED",
          targetResource: targetUserId,
          ipAddress: ip,
          details: `Admin ${adminName} permanently deleted user ${targetUser.fullName} (${targetUser.email}, ID: ${targetUserId}) and removed associated profile/photo records.`,
        },
      });
      return;
    }

    // Preserve financial payment & credit audit trails while preventing login and clearing personal profile media.
    await tx.user.update({
      where: { id: targetUserId },
      data: {
        status: "DELETION_REQUESTED",
        passwordHash: `DELETED_${crypto.randomBytes(32).toString("hex")}`,
      },
    });

    await tx.shortlist.deleteMany({ where: { userId: targetUserId } });
    await tx.notification.deleteMany({ where: { userId: targetUserId } });
    await tx.interest.deleteMany({
      where: { OR: [{ senderId: targetUserId }, { receiverId: targetUserId }] },
    });

    if (targetUser.profile) {
      await tx.partnerPreference.deleteMany({
        where: { profileId: targetUser.profile.id },
      });
      await tx.matrimonialProfile.update({
        where: { id: targetUser.profile.id },
        data: {
          profileStatus: "SUSPENDED",
          isVerified: false,
          headline: null,
          bio: null,
          fathersOccupation: null,
          mothersOccupation: null,
          siblingsDetails: null,
        },
      });
    }

    await tx.adminAuditLog.create({
      data: {
        adminId,
        action: "USER_ACCOUNT_DELETED_RETENTION",
        targetResource: targetUserId,
        ipAddress: ip,
        details: `Admin ${adminName} deleted/disabled login and cleared profile/photos for ${targetUser.fullName} (${targetUser.email}, ID: ${targetUserId}) while preserving ${financialRecordCount} financial audit records.`,
      },
    });
  });

  return {
    mode: hasFinancialAuditRecords ? ("RETENTION_ARCHIVED" as const) : ("DELETED" as const),
    preservedFinancialRecords: financialRecordCount,
    deletedUserId: targetUserId,
    deletedUserName: targetUser.fullName,
    deletedUserEmail: targetUser.email,
  };
}
