import { z } from "zod";
import { prisma } from "@backend/lib/prisma";
import {
  ADMIN_ROLES,
  jsonError,
  jsonSuccess,
  parseSafeJsonObject,
  withApiAuth,
} from "@backend/lib/api-auth";

const inquiryUpdateSchema = z
  .object({
    status: z.enum(["NEW", "IN_PROGRESS", "RESOLVED"]),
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
    const { status, adminNotes } = inquiryUpdateSchema.parse(parsedBody.data);

    const existingInquiry = await prisma.contactInquiry.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existingInquiry) {
      return jsonError("Inquiry not found.", 404);
    }

    const inquiry = await prisma.$transaction(async (tx) => {
      const updated = await tx.contactInquiry.update({
        where: { id },
        data: {
          status,
          adminNotes: adminNotes !== undefined ? adminNotes || null : undefined,
        },
      });

      await tx.adminAuditLog.create({
        data: {
          adminId: session.userId,
          action: `INQUIRY_${status}`,
          targetResource: id,
          ipAddress: ip,
          details: adminNotes || `Inquiry ${id} updated to ${status}`,
        },
      });

      return updated;
    });

    return jsonSuccess({
      success: true,
      message: `Inquiry marked as ${status.replace("_", " ").toLowerCase()}.`,
      inquiry,
    });
  },
  { roles: ADMIN_ROLES }
);
