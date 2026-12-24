import { NextResponse } from "next/server";
import { prisma } from "@backend/lib/prisma";
import { BRAND_NAME, BRAND_SLUG } from "@frontend/lib/brand";
import { NO_STORE_HEADERS, jsonError, withApiAuth } from "@backend/lib/api-auth";

export const GET = withApiAuth(async (_req, _ctx, { session }) => {
  const userData = await prisma.user.findUnique({
    where: { id: session.userId },
    include: {
      profile: {
        include: {
          photos: true,
          partnerPreference: true,
        },
      },
      sentInterests: true,
      receivedInterests: true,
      shortlists: true,
      notificationPref: true,
      subscription: { include: { plan: true } },
      consents: true,
    },
  });

  if (!userData) {
    return jsonError("User not found.", 404);
  }

  const safeData = {
    ...userData,
    passwordHash: undefined,
    exportTimestamp: new Date().toISOString(),
    dataCompliance: `${BRAND_NAME} Kashmiri Matrimonial Data Export`,
  };

  return new NextResponse(JSON.stringify(safeData, null, 2), {
    headers: {
      ...NO_STORE_HEADERS,
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="${BRAND_SLUG}-data-${session.userId}.json"`,
    },
  });
});
