import { z } from "zod";
import { prisma } from "@backend/lib/prisma";
import {
  jsonError,
  jsonSuccess,
  parseSafeJsonObject,
  withApiAuth,
} from "@backend/lib/api-auth";

const shortlistSchema = z
  .object({
    profileId: z.string().trim().min(1, "Profile ID is required"),
  })
  .strict();

export const POST = withApiAuth(async (req, _ctx, { session }) => {
  const parsedBody = await parseSafeJsonObject(req);
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  const { profileId } = shortlistSchema.parse(parsedBody.data);

  const profile = await prisma.matrimonialProfile.findUnique({
    where: { id: profileId },
    select: { id: true, userId: true, profileStatus: true },
  });

  if (!profile || profile.profileStatus !== "PUBLISHED") {
    return jsonError("Profile not found.", 404);
  }

  if (profile.userId === session.userId) {
    return jsonError("You cannot shortlist your own profile.", 400);
  }

  const isBlocked = await prisma.block.findFirst({
    where: {
      OR: [
        { blockerId: session.userId, blockedId: profile.userId },
        { blockerId: profile.userId, blockedId: session.userId },
      ],
    },
  });

  if (isBlocked) {
    return jsonError("Unable to interact with this profile.", 403);
  }

  const existing = await prisma.shortlist.findUnique({
    where: {
      userId_profileId: {
        userId: session.userId,
        profileId,
      },
    },
  });

  if (existing) {
    await prisma.shortlist.delete({
      where: { id: existing.id },
    });
    return jsonSuccess({
      success: true,
      shortlisted: false,
      message: "Removed from your shortlist.",
    });
  }

  await prisma.shortlist.create({
    data: {
      userId: session.userId,
      profileId,
    },
  });

  return jsonSuccess({
    success: true,
    shortlisted: true,
    message: "Profile saved to your shortlist.",
  });
});
