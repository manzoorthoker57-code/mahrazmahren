import { z } from "zod";
import {
  ADMIN_ROLES,
  jsonError,
  jsonSuccess,
  parseSafeJsonObject,
  withApiAuth,
} from "@backend/lib/api-auth";
import { reviewPackagePurchasePayment } from "@backend/lib/credit-unlock";

const reviewSchema = z
  .object({
    status: z.enum(["APPROVED", "REJECTED"]),
    rejectionReason: z.string().trim().max(500).optional(),
    adminNotes: z.string().trim().max(500).optional(),
  })
  .strict();

export const PUT = withApiAuth<{ params: Promise<{ id: string }> }>(
  async (req, { params }, { session, ip }) => {
    const parsedBody = await parseSafeJsonObject(req);
    if (!parsedBody.ok) {
      return parsedBody.response;
    }

    const { status, rejectionReason, adminNotes } = reviewSchema.parse(
      parsedBody.data
    );
    const { id } = await params;

    const result = await reviewPackagePurchasePayment({
      paymentId: id,
      adminId: session.userId,
      status,
      rejectionReason,
      adminNotes,
      ip,
    });

    if (!result.ok) {
      return jsonError(result.error, result.status);
    }

    return jsonSuccess({
      success: true,
      message: result.message,
      payment: result.payment,
    });
  },
  { roles: ADMIN_ROLES }
);
