import { prisma, SAFE_PHOTO_SELECT } from "@backend/lib/prisma";
import { jsonError, jsonSuccess, withApiAuth } from "@backend/lib/api-auth";
import {
  MAX_PHOTOS_PER_PROFILE,
  validateProfilePhotoFile,
} from "@backend/lib/photo-security";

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
    if (!contentType.includes("multipart/form-data")) {
      return jsonError("Photo upload must use multipart/form-data.", 415);
    }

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

    const validation = await validateProfilePhotoFile(fileEntry);
    if (!validation.ok) {
      return jsonError(validation.error, 400);
    }

    const captionRaw = formData.get("caption");
    const caption =
      typeof captionRaw === "string" && captionRaw.trim().length > 0
        ? captionRaw.trim().slice(0, 120)
        : null;

    const replacePhotoIdRaw = formData.get("replacePhotoId");
    const replacePhotoId =
      typeof replacePhotoIdRaw === "string" && replacePhotoIdRaw.trim().length > 0
        ? replacePhotoIdRaw.trim()
        : null;

    const requestedPrimary = formData.get("isPrimary") === "true";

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
            url: `/api/profile/photo/${target.id}`,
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
        data: { url: `/api/profile/photo/${created.id}` },
        select: SAFE_PHOTO_SELECT,
      });
    });

    const photos = await prisma.profilePhoto.findMany({
      where: { profileId: profile.id },
      select: SAFE_PHOTO_SELECT,
      orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
    });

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
      maxRequests: 25,
      windowMs: 60 * 60 * 1000,
      errorMessage: "Too many photo uploads. Please wait before trying again.",
    },
  }
);
