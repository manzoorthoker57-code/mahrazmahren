import { z } from "zod";
import { prisma } from "@backend/lib/prisma";
import {
  jsonError,
  jsonSuccess,
  parseSafeJsonObject,
  withApiAuth,
} from "@backend/lib/api-auth";

function isSafeImageUrl(value: string): boolean {
  if (value.startsWith("/")) return !value.startsWith("//");
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

const photoSchema = z
  .object({
    url: z
      .string()
      .trim()
      .min(1, "Image URL is required")
      .max(1000)
      .refine(isSafeImageUrl, {
        message: "Image URL must use http(s) or a relative path.",
      }),
    caption: z.string().trim().max(200).optional().nullable(),
    isPrimary: z.boolean().optional(),
  })
  .strict();

export const POST = withApiAuth(async (req, _ctx, { session }) => {
  const parsedBody = await parseSafeJsonObject(req);
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  const { url, caption, isPrimary } = photoSchema.parse(parsedBody.data);

  const profile = await prisma.matrimonialProfile.findUnique({
    where: { userId: session.userId },
  });

  if (!profile) {
    return jsonError("Profile not found.", 404);
  }

  const photo = await prisma.$transaction(async (tx) => {
    if (isPrimary) {
      await tx.profilePhoto.updateMany({
        where: { profileId: profile.id },
        data: { isPrimary: false },
      });
    }

    return tx.profilePhoto.create({
      data: {
        profileId: profile.id,
        url,
        caption: caption || null,
        isPrimary: isPrimary ?? true,
        isApproved: true,
      },
    });
  });

  return jsonSuccess({
    success: true,
    message: "Profile photo saved.",
    photo,
  });
});
