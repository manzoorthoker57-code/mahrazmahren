import { z } from "zod";
import { prisma } from "@backend/lib/prisma";
import { clearSession } from "@backend/lib/auth";
import { jsonSuccess, parseSafeJsonObject, withApiAuth } from "@backend/lib/api-auth";

const userStatusSchema = z
  .object({
    action: z.enum(["DEACTIVATE", "REQUEST_DELETION"]),
    reason: z.string().trim().max(500).optional(),
  })
  .strict();

export const POST = withApiAuth(async (req, _ctx, { session, ip }) => {
  const parsedBody = await parseSafeJsonObject(req);
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  const { action, reason } = userStatusSchema.parse(parsedBody.data);

  if (action === "DEACTIVATE") {
    await prisma.$transaction([
      prisma.user.update({
        where: { id: session.userId },
        data: { status: "DEACTIVATED" },
      }),
      prisma.session.deleteMany({
        where: { userId: session.userId },
      }),
    ]);
    await clearSession();
    return jsonSuccess({
      success: true,
      message: "Account has been deactivated.",
    });
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: session.userId },
      data: { status: "DELETION_REQUESTED" },
    }),
    prisma.session.deleteMany({
      where: { userId: session.userId },
    }),
    prisma.adminAuditLog.create({
      data: {
        adminId: session.userId,
        action: "ACCOUNT_DELETION_REQUESTED",
        targetResource: session.userId,
        ipAddress: ip,
        details: reason || "User requested account deletion",
      },
    }),
  ]);
  await clearSession();

  return jsonSuccess({
    success: true,
    message: "Your deletion request has been registered and will be processed according to retention policies.",
  });
});
