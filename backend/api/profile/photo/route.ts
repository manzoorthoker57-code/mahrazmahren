import { z } from "zod";
import { prisma, SAFE_PHOTO_SELECT } from "@backend/lib/prisma";
import {
  jsonError,
  jsonSuccess,
  parseSafeJsonObject,
  withApiAuth,
} from "@backend/lib/api-auth";
import {
  MAX_PHOTOS_PER_PROFILE,
  assembleChunkedPhotoUpload,
  buildVersionedPhotoUrl,
  revalidateProfilePhotoPaths,
  validateProfilePhotoFile,
  type ValidatedPhotoResult,
} from "@backend/lib/photo-security";

const chunkedFinalizeSchema = z
  .object({
    uploadId: z
      .string()
      .trim()
      .regex(/^[a-zA-Z0-9_-]{8,64}$/, "Invalid upload session identifier."),
    replacePhotoId: z.string().trim().min(1).max(64).optional().nullable(),
    isPrimary: z.boolean().optional(),
    caption: z.string().trim().max(120).optional().nullable(),
  })
  .strict();

export const GET = withApiAuth(async (_req, _ctx, { session }) => {
  const profile = await prisma.matrimonialProfile.findUnique({
    where: { userId: session.userId },
    select: {
      id: true,
      photos: {
        select: SAFE_PHOTO_SELECT,
        orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
      },
    },
  });

  if (!profile) {
    return jsonSuccess({ photos: [] });
  }

  return jsonSuccess({ photos: profile.photos });
});

export const POST = withApiAuth(
  async (req, _ctx, { session }) => {
    const contentType = req.headers.get("content-type")?.toLowerCase() || "";
    let validation: ValidatedPhotoResult;
    let caption: string | null = null;
    let replacePhotoId: string | null = null;
    let requestedPrimary = false;

    if (contentType.includes("application/json")) {
      const parsedBody = await parseSafeJsonObject(req, 8192);
      if (!parsedBody.ok) {
        return parsedBody.response;
      }
      const meta = chunkedFinalizeSchema.parse(parsedBody.data);
      validation = await assembleChunkedPhotoUpload(session.userId, meta.uploadId);
      caption = meta.caption || null;
      replacePhotoId = meta.replacePhotoId || null;
      requestedPrimary = Boolean(meta.isPrimary);
    } else if (contentType.includes("multipart/form-data")) {
      let formData: FormData;
      try {
        formData = await req.formData();
      } catch {
        return jsonError("Unable to read uploaded photo form data.", 400);
      }

      const fileEntry = formData.get("photo");
      if (!(fileEntry instanceof Blob)) {
        return jsonError(
          "Please select a profile image file (JPG, JPEG, PNG, or WEBP).",
          400
        );
      }

      validation = await validateProfilePhotoFile(fileEntry);

      const captionRaw = formData.get("caption");
      caption =
        typeof captionRaw === "string" && captionRaw.trim().length > 0
          ? captionRaw.trim().slice(0, 120)
          : null;

      const replacePhotoIdRaw = formData.get("replacePhotoId");
      replacePhotoId =
        typeof replacePhotoIdRaw === "string" && replacePhotoIdRaw.trim().length > 0
          ? replacePhotoIdRaw.trim()
          : null;

      requestedPrimary = formData.get("isPrimary") === "true";
    } else {
      return jsonError(
        "Photo upload must use multipart/form-data or a chunked upload reference.",
        415
      );
    }

    if (!validation.ok) {
      return jsonError(validation.error, 400);
    }

    const profile = await prisma.matrimonialProfile.findUnique({
      where: { userId: session.userId },
      select: {
        id: true,
        photos: {
          select: {
            id: true,
            isPrimary: true,
            imageData: true,
          },
        },
      },
    });

    if (!profile) {
      return jsonError("Matrimonial profile not found for your account.", 404);
    }

    if (replacePhotoId) {
      const target = profile.photos.find((p) => p.id === replacePhotoId);
      if (!target) {
        return jsonError("Selected photo does not belong to your profile.", 404);
      }

      const savedPhoto = await prisma.$transaction(async (tx) => {
        if (requestedPrimary) {
          await tx.profilePhoto.updateMany({
            where: { profileId: profile.id, id: { not: target.id } },
            data: { isPrimary: false },
          });
        }

        return tx.profilePhoto.update({
          where: { id: target.id },
          data: {
            url: buildVersionedPhotoUrl(target.id),
            imageData: validation.imageData,
            mimeType: validation.mimeType,
            fileName: validation.fileName,
            sizeBytes: validation.sizeBytes,
            width: validation.width,
            height: validation.height,
            caption,
            ...(requestedPrimary ? { isPrimary: true } : {}),
            isApproved: true,
          },
          select: SAFE_PHOTO_SELECT,
        });
      });

      const photos = await prisma.profilePhoto.findMany({
        where: { profileId: profile.id },
        select: SAFE_PHOTO_SELECT,
        orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
      });

      revalidateProfilePhotoPaths(profile.id);

      return jsonSuccess({
        success: true,
        message: "Profile photo replaced successfully.",
        photo: savedPhoto,
        photos,
      });
    }

    if (profile.photos.length >= MAX_PHOTOS_PER_PROFILE) {
      return jsonError(
        `Maximum ${MAX_PHOTOS_PER_PROFILE} photos are allowed per profile. Please replace or delete an existing photo first.`,
        400
      );
    }

    const hasExistingUploadedPhoto = profile.photos.some(
      (p) => typeof p.imageData === "string" && p.imageData.length > 0
    );
    const shouldBePrimary = requestedPrimary || !hasExistingUploadedPhoto;

    const savedPhoto = await prisma.$transaction(async (tx) => {
      if (shouldBePrimary) {
        await tx.profilePhoto.updateMany({
          where: { profileId: profile.id },
          data: { isPrimary: false },
        });
      }

      const created = await tx.profilePhoto.create({
        data: {
          profileId: profile.id,
          url: "/api/profile/photo/pending",
          imageData: validation.imageData,
          mimeType: validation.mimeType,
          fileName: validation.fileName,
          sizeBytes: validation.sizeBytes,
          width: validation.width,
          height: validation.height,
          caption,
          isPrimary: shouldBePrimary,
          isApproved: true,
        },
        select: { id: true },
      });

      return tx.profilePhoto.update({
        where: { id: created.id },
        data: { url: buildVersionedPhotoUrl(created.id) },
        select: SAFE_PHOTO_SELECT,
      });
    });

    const photos = await prisma.profilePhoto.findMany({
      where: { profileId: profile.id },
      select: SAFE_PHOTO_SELECT,
      orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
    });

    revalidateProfilePhotoPaths(profile.id);

    return jsonSuccess(
      {
        success: true,
        message: "Profile photo uploaded and saved securely.",
        photo: savedPhoto,
        photos,
      },
      201
    );
  },
  {
    rateLimit: {
      prefix: "profile_photo_upload",
      maxRequests: 30,
      windowMs: 60 * 60 * 1000,
      errorMessage: "Too many photo uploads. Please wait before trying again.",
    },
  }
);
