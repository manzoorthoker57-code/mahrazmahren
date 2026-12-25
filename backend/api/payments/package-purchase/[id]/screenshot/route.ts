import { NextResponse } from "next/server";
import { prisma } from "@backend/lib/prisma";
import {
  ADMIN_ROLES,
  NO_STORE_HEADERS,
  jsonError,
  withApiAuth,
} from "@backend/lib/api-auth";
import { decodeScreenshotDataUrl } from "@backend/lib/payment-security";

export const GET = withApiAuth<{ params: Promise<{ id: string }> }>(
  async (_req, { params }, { session }) => {
    const { id } = await params;

    const payment = await prisma.packagePurchasePayment.findUnique({
      where: { id },
      select: {
        id: true,
        userId: true,
        screenshotData: true,
        screenshotMimeType: true,
      },
    });

    if (!payment) {
      return jsonError("Payment verification record not found.", 404);
    }

    const isAdmin = (ADMIN_ROLES as readonly string[]).includes(session.role);
    if (payment.userId !== session.userId && !isAdmin) {
      return jsonError("You are not authorized to view this payment screenshot.", 403);
    }

    const buffer = decodeScreenshotDataUrl(
      payment.screenshotData,
      payment.screenshotMimeType
    );
    if (!buffer) {
      return jsonError("Stored payment screenshot could not be decoded.", 404);
    }

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        ...NO_STORE_HEADERS,
        "Content-Type": payment.screenshotMimeType,
        "Content-Disposition": "inline",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }
);
