import { z } from "zod";
import { prisma } from "@backend/lib/prisma";
import {
  jsonError,
  jsonSuccess,
  parseSafeJsonObject,
  withApiAuth,
} from "@backend/lib/api-auth";

const reportSchema = z
  .object({
    reportedUserId: z.string().trim().min(1).optional(),
    reportedProfileId: z.string().trim().min(1).optional(),
    reason: z.string().trim().min(3, "Reason is required").max(200),
    details: z.string().trim().max(1000).optional(),
  })
  .strict()
  .refine((d) => Boolean(d.reportedUserId || d.reportedProfileId), {
    message: "A reported user or profile ID is required.",
  });

export const POST = withApiAuth(
  async (req, _ctx, { session }) => {
    const parsedBody = await parseSafeJsonObject(req);
    if (!parsedBody.ok) {
      return parsedBody.response;
    }

    const validated = reportSchema.parse(parsedBody.data);

    if (validated.reportedUserId && validated.reportedUserId === session.userId) {
      return jsonError("You cannot report your own account.", 400);
    }

    const report = await prisma.report.create({
      data: {
        reporterId: session.userId,
        reportedUserId: validated.reportedUserId || null,
        reportedProfileId: validated.reportedProfileId || null,
        reason: validated.reason,
        details: validated.details || null,
        status: "PENDING",
      },
    });

    return jsonSuccess({
      success: true,
      message: "Report submitted securely for safety moderation.",
      reportId: report.id,
    });
  },
  {
    rateLimit: {
      prefix: "submit_report",
      maxRequests: 10,
      windowMs: 60 * 1000,
    },
  }
);
