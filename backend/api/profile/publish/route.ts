import { prisma, SAFE_PHOTO_SELECT } from "@backend/lib/prisma";
import { BRAND_NAME } from "@frontend/lib/brand";
import { jsonError, jsonSuccess, withApiAuth } from "@backend/lib/api-auth";

export const POST = withApiAuth(async (_req, _ctx, { session }) => {
  const profile = await prisma.matrimonialProfile.findUnique({
    where: { userId: session.userId },
    include: {
      photos: {
        select: SAFE_PHOTO_SELECT,
      },
    },
  });

  if (!profile) {
    return jsonError("Profile not found.", 404);
  }

  if (profile.profileStatus === "SUSPENDED" || profile.profileStatus === "REJECTED") {
    return jsonError(
      "Your profile cannot be self-published while under moderation hold. Please contact support.",
      403
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    const published = await tx.matrimonialProfile.update({
      where: { id: profile.id },
      data: {
        profileStatus: "PUBLISHED",
        completionPercentage: Math.max(85, profile.completionPercentage),
      },
    });

    await tx.notification.create({
      data: {
        userId: session.userId,
        type: "PROFILE_APPROVED",
        title: "Profile Published Successfully",
        message: `Your profile is now live on ${BRAND_NAME}. Compatible matches can now discover you.`,
        link: "/dashboard",
      },
    });

    return published;
  });

  return jsonSuccess({
    success: true,
    message: `Your profile is now published on ${BRAND_NAME}!`,
    profile: updated,
  });
});
