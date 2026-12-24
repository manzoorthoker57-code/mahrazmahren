import { z } from "zod";
import { prisma } from "@backend/lib/prisma";
import {
  ADMIN_ROLES,
  jsonError,
  jsonSuccess,
  parseSafeJsonObject,
  withApiAuth,
} from "@backend/lib/api-auth";

const moderationSchema = z
  .object({
    profileId: z.string().trim().min(1, "Profile ID is required"),
    status: z.enum(["PUBLISHED", "REJECTED", "SUSPENDED"]),
    rejectionReason: z.string().trim().max(500).optional(),
  })
  .strict();

export const PUT = withApiAuth(
  async (req, _ctx, { session, ip }) => {
    const parsedBody = await parseSafeJsonObject(req);
    if (!parsedBody.ok) {
      return parsedBody.response;
    }

    const { profileId, status, rejectionReason } = moderationSchema.parse(parsedBody.data);

    const existingProfile = await prisma.matrimonialProfile.findUnique({
      where: { id: profileId },
      select: { id: true, userId: true },
    });

    if (!existingProfile) {
      return jsonError("Profile not found.", 404);
    }

    const profile = await prisma.$transaction(async (tx) => {
      const updated = await tx.matrimonialProfile.update({
        where: { id: profileId },
        data: {
          profileStatus: status,
          rejectionReason: rejectionReason || null,
        },
        include: { user: { select: { id: true, fullName: true } } },
      });

      await tx.moderationAction.create({
        data: {
          adminId: session.userId,
          targetUserId: updated.userId,
          actionType: status === "PUBLISHED" ? "APPROVE_PROFILE" : "REJECT_PROFILE",
          reason: rejectionReason || null,
          details: `Profile moderated to ${status}`,
        },
      });

      await tx.adminAuditLog.create({
        data: {
          adminId: session.userId,
          action: `PROFILE_${status}`,
          targetResource: profileId,
          ipAddress: ip,
          details: `Moderated profile ${profileId} to ${status}`,
        },
      });

      await tx.notification.create({
        data: {
          userId: updated.userId,
          type: "PROFILE_MODERATION",
          title: status === "PUBLISHED" ? "Profile Approved!" : "Profile Review Update",
          message:
            status === "PUBLISHED"
              ? "Your matrimonial profile has been approved and published to discovery."
              : `Your profile requires updates: ${rejectionReason || "Please review community guidelines"}`,
          link: "/dashboard",
        },
      });

      return updated;
    });

    return jsonSuccess({
      success: true,
      message: `Profile updated to ${status.toLowerCase()}.`,
      profile,
    });
  },
  { roles: ADMIN_ROLES }
);
