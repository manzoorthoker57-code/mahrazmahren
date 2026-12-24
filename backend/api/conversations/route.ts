import { prisma } from "@backend/lib/prisma";
import { jsonSuccess, withApiAuth } from "@backend/lib/api-auth";

export const GET = withApiAuth(async (_req, _ctx, { session }) => {
  const conversations = await prisma.conversation.findMany({
    where: {
      participants: {
        some: { userId: session.userId },
      },
    },
    include: {
      participants: {
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
              role: true,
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
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  return jsonSuccess({ conversations });
});
