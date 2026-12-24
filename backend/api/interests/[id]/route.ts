import { z } from "zod";
import { prisma } from "@backend/lib/prisma";
import {
  jsonError,
  jsonSuccess,
  parseSafeJsonObject,
  withApiAuth,
} from "@backend/lib/api-auth";

const interestActionSchema = z
  .object({
    action: z.enum(["ACCEPT", "DECLINE", "WITHDRAW"]),
  })
  .strict();

export const PUT = withApiAuth<{ params: Promise<{ id: string }> }>(
  async (req, { params }, { session }) => {
    const parsedBody = await parseSafeJsonObject(req);
    if (!parsedBody.ok) {
      return parsedBody.response;
    }

    const { id } = await params;
    const { action } = interestActionSchema.parse(parsedBody.data);

    const interest = await prisma.interest.findUnique({
      where: { id },
      include: {
        sender: { select: { id: true, fullName: true } },
        receiver: { select: { id: true, fullName: true } },
      },
    });

    if (!interest) {
      return jsonError("Interest record not found.", 404);
    }

    if (action === "ACCEPT") {
      if (interest.receiverId !== session.userId) {
        return jsonError("Only the recipient can accept an interest.", 403);
      }

      if (interest.status !== "PENDING") {
        return jsonError("Interest is not in pending state.", 400);
      }

      const [user1Id, user2Id] = [interest.senderId, interest.receiverId].sort();

      const result = await prisma.$transaction(async (tx) => {
        const updatedInterest = await tx.interest.update({
          where: { id: interest.id },
          data: { status: "ACCEPTED", updatedAt: new Date() },
        });

        const match = await tx.match.upsert({
          where: {
            user1Id_user2Id: { user1Id, user2Id },
          },
          create: { user1Id, user2Id },
          update: {},
        });

        let conversation = await tx.conversation.findFirst({
          where: {
            AND: [
              { participants: { some: { userId: user1Id } } },
              { participants: { some: { userId: user2Id } } },
            ],
          },
        });

        if (!conversation) {
          conversation = await tx.conversation.create({ data: {} });
          await tx.conversationParticipant.createMany({
            data: [
              { conversationId: conversation.id, userId: user1Id },
              { conversationId: conversation.id, userId: user2Id },
            ],
          });
        }

        await tx.notification.create({
          data: {
            userId: interest.senderId,
            type: "INTEREST_ACCEPTED",
            title: "Interest Accepted!",
            message: `${session.fullName} accepted your interest. You can now communicate respectfully.`,
            link: "/dashboard/messages",
          },
        });

        return { updatedInterest, match, conversationId: conversation.id };
      });

      return jsonSuccess({
        success: true,
        message: "Interest accepted! Mutual match created.",
        ...result,
      });
    }

    if (action === "DECLINE") {
      if (interest.receiverId !== session.userId) {
        return jsonError("Only the recipient can decline an interest.", 403);
      }

      if (interest.status !== "PENDING") {
        return jsonError("Only pending interests can be declined.", 400);
      }

      const updatedInterest = await prisma.interest.update({
        where: { id: interest.id },
        data: { status: "DECLINED", updatedAt: new Date() },
      });

      return jsonSuccess({
        success: true,
        message: "Interest request declined.",
        updatedInterest,
      });
    }

    if (interest.senderId !== session.userId) {
      return jsonError("Only the sender can withdraw a sent interest.", 403);
    }

    if (interest.status !== "PENDING") {
      return jsonError("Only pending interests can be withdrawn.", 400);
    }

    const updatedInterest = await prisma.interest.update({
      where: { id: interest.id },
      data: { status: "WITHDRAWN", updatedAt: new Date() },
    });

    return jsonSuccess({
      success: true,
      message: "Interest request withdrawn.",
      updatedInterest,
    });
  }
);
