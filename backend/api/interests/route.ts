import { z } from "zod";
import { prisma, SAFE_MEMBER_SELECT } from "@backend/lib/prisma";
import {
  jsonError,
  jsonSuccess,
  parseSafeJsonObject,
  withApiAuth,
} from "@backend/lib/api-auth";

const interestSchema = z
  .object({
    receiverId: z.string().trim().min(1, "Recipient ID is required"),
    message: z.string().trim().max(500).optional(),
  })
  .strict();

export const POST = withApiAuth(
  async (req, _ctx, { session }) => {
    const parsedBody = await parseSafeJsonObject(req);
    if (!parsedBody.ok) {
      return parsedBody.response;
    }

    const { receiverId, message } = interestSchema.parse(parsedBody.data);

    if (session.userId === receiverId) {
      return jsonError("You cannot express interest in your own profile.", 400);
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: receiverId },
      select: { id: true, status: true },
    });

    if (!targetUser || targetUser.status !== "ACTIVE") {
      return jsonError("Recipient profile is unavailable.", 404);
    }

    const isBlocked = await prisma.block.findFirst({
      where: {
        OR: [
          { blockerId: session.userId, blockedId: receiverId },
          { blockerId: receiverId, blockedId: session.userId },
        ],
      },
    });

    if (isBlocked) {
      return jsonError("Unable to interact with this profile.", 403);
    }

    const existing = await prisma.interest.findUnique({
      where: {
        senderId_receiverId: {
          senderId: session.userId,
          receiverId,
        },
      },
    });

    if (existing?.status === "PENDING") {
      return jsonError("An interest request is already pending with this profile.", 400);
    }
    if (existing?.status === "ACCEPTED") {
      return jsonError("You are already connected with this profile.", 400);
    }

    const interest = await prisma.interest.upsert({
      where: {
        senderId_receiverId: {
          senderId: session.userId,
          receiverId,
        },
      },
      create: {
        senderId: session.userId,
        receiverId,
        status: "PENDING",
        message:
          message ||
          "Assalamu Alaikum. I would be honored to connect regarding a respectful matrimonial alliance.",
      },
      update: {
        status: "PENDING",
        message: message || null,
        updatedAt: new Date(),
      },
    });

    await prisma.notification.create({
      data: {
        userId: receiverId,
        type: "INTEREST_RECEIVED",
        title: "New Interest Received",
        message: `${session.fullName} expressed interest in your matrimonial profile.`,
        link: "/dashboard/interests",
      },
    });

    return jsonSuccess({
      success: true,
      message: "Interest request sent respectfully.",
      interest,
    });
  },
  {
    unauthorizedMessage: "Please log in to express interest.",
    rateLimit: {
      prefix: "send_interest",
      maxRequests: 20,
      windowMs: 60 * 1000,
    },
  }
);

export const GET = withApiAuth(async (req, _ctx, { session }) => {
  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") || "received";

  if (type === "sent") {
    const interests = await prisma.interest.findMany({
      where: { senderId: session.userId },
      include: {
        receiver: {
          select: {
            ...SAFE_MEMBER_SELECT,
            profile: {
              include: { photos: { where: { isPrimary: true } } },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    return jsonSuccess({ interests });
  }

  const interests = await prisma.interest.findMany({
    where: { receiverId: session.userId },
    include: {
      sender: {
        select: {
          ...SAFE_MEMBER_SELECT,
          profile: {
            include: { photos: { where: { isPrimary: true } } },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return jsonSuccess({ interests });
});
