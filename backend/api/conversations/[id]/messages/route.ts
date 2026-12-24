import { z } from "zod";
import { prisma } from "@backend/lib/prisma";
import {
  jsonError,
  jsonSuccess,
  parseSafeJsonObject,
  withApiAuth,
} from "@backend/lib/api-auth";

const messageSchema = z
  .object({
    content: z.string().trim().min(1, "Message cannot be empty").max(2000),
  })
  .strict();

export const POST = withApiAuth<{ params: Promise<{ id: string }> }>(
  async (req, { params }, { session }) => {
    const parsedBody = await parseSafeJsonObject(req);
    if (!parsedBody.ok) {
      return parsedBody.response;
    }

    const { id } = await params;
    const { content } = messageSchema.parse(parsedBody.data);

    const participants = await prisma.conversationParticipant.findMany({
      where: { conversationId: id },
    });

    const isMember = participants.some((p) => p.userId === session.userId);
    if (!isMember) {
      return jsonError("Access denied to conversation.", 403);
    }

    const otherParticipant = participants.find((p) => p.userId !== session.userId);
    if (!otherParticipant) {
      return jsonError("No recipient found in conversation.", 400);
    }

    const isBlocked = await prisma.block.findFirst({
      where: {
        OR: [
          { blockerId: session.userId, blockedId: otherParticipant.userId },
          { blockerId: otherParticipant.userId, blockedId: session.userId },
        ],
      },
    });

    if (isBlocked) {
      return jsonError("Communication is disabled due to a block preference.", 403);
    }

    const [message] = await prisma.$transaction([
      prisma.message.create({
        data: {
          conversationId: id,
          senderId: session.userId,
          content,
        },
      }),
      prisma.conversation.update({
        where: { id },
        data: { updatedAt: new Date() },
      }),
      prisma.notification.create({
        data: {
          userId: otherParticipant.userId,
          type: "MESSAGE",
          title: "New Message Received",
          message: `${session.fullName} sent you a matrimonial message.`,
          link: `/dashboard/messages?conversationId=${id}`,
        },
      }),
    ]);

    return jsonSuccess({ success: true, message });
  },
  {
    rateLimit: {
      prefix: "send_message",
      maxRequests: 30,
      windowMs: 60 * 1000,
    },
  }
);
