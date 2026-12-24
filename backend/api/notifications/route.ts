import { z } from "zod";
import { prisma } from "@backend/lib/prisma";
import {
  jsonError,
  jsonSuccess,
  parseSafeJsonObject,
  withApiAuth,
} from "@backend/lib/api-auth";

const notificationUpdateSchema = z
  .object({
    notificationId: z.string().trim().min(1).optional(),
    markAll: z.boolean().optional(),
  })
  .strict()
  .refine((d) => d.markAll === true || Boolean(d.notificationId), {
    message: "Provide notificationId or markAll.",
  });

export const GET = withApiAuth(async (_req, _ctx, { session }) => {
  const notifications = await prisma.notification.findMany({
    where: { userId: session.userId },
    orderBy: { createdAt: "desc" },
    take: 30,
  });

  return jsonSuccess({ notifications });
});

export const PUT = withApiAuth(async (req, _ctx, { session }) => {
  const parsedBody = await parseSafeJsonObject(req);
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  const { notificationId, markAll } = notificationUpdateSchema.parse(parsedBody.data);

  if (markAll) {
    await prisma.notification.updateMany({
      where: { userId: session.userId, isRead: false },
      data: { isRead: true },
    });
    return jsonSuccess({
      success: true,
      message: "All notifications marked as read.",
    });
  }

  const updated = await prisma.notification.updateMany({
    where: { id: notificationId, userId: session.userId },
    data: { isRead: true },
  });

  if (updated.count === 0) {
    return jsonError("Notification not found.", 404);
  }

  return jsonSuccess({
    success: true,
    message: "Notification marked as read.",
  });
});
