import { z } from "zod";
import { prisma } from "@backend/lib/prisma";
import {
  jsonError,
  jsonSuccess,
  parseSafeJsonObject,
  withApiAuth,
} from "@backend/lib/api-auth";

const blockSchema = z
  .object({
    blockedId: z.string().trim().min(1, "Target user ID is required"),
    reason: z.string().trim().max(300).optional(),
  })
  .strict();

export const POST = withApiAuth(async (req, _ctx, { session }) => {
  const parsedBody = await parseSafeJsonObject(req);
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  const { blockedId, reason } = blockSchema.parse(parsedBody.data);

  if (session.userId === blockedId) {
    return jsonError("Cannot block yourself.", 400);
  }

  const targetUser = await prisma.user.findUnique({
    where: { id: blockedId },
    select: { id: true },
  });

  if (!targetUser) {
    return jsonError("User not found.", 404);
  }

  const block = await prisma.block.upsert({
    where: {
      blockerId_blockedId: {
        blockerId: session.userId,
        blockedId,
      },
    },
    create: {
      blockerId: session.userId,
      blockedId,
      reason: reason || "User preference",
    },
    update: {
      reason: reason || undefined,
    },
  });

  return jsonSuccess({
    success: true,
    message: "Member has been blocked.",
    block,
  });
});

export const DELETE = withApiAuth(async (req, _ctx, { session }) => {
  const parsedBody = await parseSafeJsonObject(req);
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  const { blockedId } = blockSchema.pick({ blockedId: true }).parse(parsedBody.data);

  await prisma.block.deleteMany({
    where: {
      blockerId: session.userId,
      blockedId,
    },
  });

  return jsonSuccess({
    success: true,
    message: "Member has been unblocked.",
  });
});
