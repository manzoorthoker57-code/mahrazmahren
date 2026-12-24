import { prisma } from "@backend/lib/prisma";
import { jsonError, jsonSuccess, withApiAuth } from "@backend/lib/api-auth";

export const GET = withApiAuth<{ params: Promise<{ id: string }> }>(
  async (_req, { params }, { session }) => {
    const { id } = await params;

    const participant = await prisma.conversationParticipant.findUnique({
      where: {
        conversationId_userId: {
          conversationId: id,
          userId: session.userId,
        },
      },
    });

    if (!participant) {
      return jsonError("Access denied to this conversation.", 403);
    }

    const conversation = await prisma.conversation.findUnique({
      where: { id },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                profile: {
                  select: {
                    id: true,
                    district: true,
                    profession: true,
                    photos: { where: { isPrimary: true } },
                  },
                },
              },
            },
          },
        },
        messages: {
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!conversation) {
      return jsonError("Conversation not found.", 404);
    }

    await prisma.message.updateMany({
      where: {
        conversationId: id,
        senderId: { not: session.userId },
        isRead: false,
      },
      data: { isRead: true },
    });

    return jsonSuccess({ conversation });
  }
);
