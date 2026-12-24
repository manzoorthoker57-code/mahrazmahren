import { z } from "zod";
import { prisma } from "@backend/lib/prisma";
import {
  ADMIN_ROLES,
  jsonError,
  jsonSuccess,
  parseSafeJsonObject,
  withApiAuth,
} from "@backend/lib/api-auth";

const reportUpdateSchema = z
  .object({
    status: z.enum(["PENDING", "UNDER_REVIEW", "RESOLVED", "DISMISSED"]),
    adminNotes: z.string().trim().max(1000).optional(),
  })
  .strict();

export const PUT = withApiAuth<{ params: Promise<{ id: string }> }>(
  async (req, { params }, { session, ip }) => {
    const parsedBody = await parseSafeJsonObject(req);
    if (!parsedBody.ok) {
      return parsedBody.response;
    }

    const { id } = await params;
    const { status, adminNotes } = reportUpdateSchema.parse(parsedBody.data);

    const existingReport = await prisma.report.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existingReport) {
      return jsonError("Report not found.", 404);
    }

    const report = await prisma.$transaction(async (tx) => {
      const updated = await tx.report.update({
        where: { id },
        data: {
          status,
          adminNotes: adminNotes || null,
          resolvedAt: status === "RESOLVED" || status === "DISMISSED" ? new Date() : undefined,
        },
      });

      await tx.adminAuditLog.create({
        data: {
          adminId: session.userId,
          action: `REPORT_${status}`,
          targetResource: id,
          ipAddress: ip,
          details: adminNotes || `Report ${id} updated to ${status}`,
        },
      });

      return updated;
    });

    return jsonSuccess({
      success: true,
      message: `Report marked as ${status.toLowerCase()}.`,
      report,
    });
  },
  { roles: ADMIN_ROLES }
);
