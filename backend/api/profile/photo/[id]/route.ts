import { NextResponse } from "next/server";
import { prisma, SAFE_PHOTO_SELECT } from "@backend/lib/prisma";
import {
  ADMIN_ROLES,
  NO_STORE_HEADERS,
  jsonError,
  jsonSuccess,
  parseSafeJsonObject,
  withApiAuth,
} from "@backend/lib/api-auth";
import {
  decodeStoredProfilePhoto,
  validateProfilePhotoFile,
} from "@backend/lib/photo-security";

export const GET = withApiAuth<{ params: Promise<{ id: string }> }>(
  async (_req, { params }, { session }) => {
    const { id } = await params;

    const photo = await prisma.profilePhoto.findUnique({
      where: { id },
      select: {
        id: true,
        profileId: true,
        imageData: true,
        mimeType: true,
        isApproved: true,
        profile: {
          select: {
            id: true,
            userId: true,
            profileStatus: true,
            photoVisibility: true,
            user: {
              select: {
                status: true,
              },
            },
          },
        },
      },
    });

    if (!photo || !photo.imageData || !photo.mimeType) {
      return jsonError("Profile photo not found.", 404);
    }

    const isOwner = photo.profile.userId === session.userId;
    const isAdmin = (ADMIN_ROLES as readonly string[]).includes(session.role);

    if (!isOwner && !isAdmin) {
      if (
        !photo.isApproved ||
        photo.profile.profileStatus !== "PUBLISHED" ||
        photo.profile.user.status !== "ACTIVE"
      ) {
        return jsonError("You are not authorized to view this profile photo.", 403);
      }

      const [blocked, unlockRecord, matchRecord, acceptedInterest] = await Promise.all([
        prisma.block.findFirst({
          where: {
            OR: [
              { blockerId: session.userId, blockedId: photo.profile.userId },
              { blockerId: photo.profile.userId, blockedId: session.userId },
            ],
          },
          select: { id: true },
        }),
        prisma.profileUnlock.findUnique({
          where: {
            userId_targetProfileId: {
              userId: session.userId,
              targetProfileId: photo.profileId,
            },
          },
          select: { id: true },
        }),
        prisma.match.findFirst({
          where: {
            OR: [
              { user1Id: session.userId, user2Id: photo.profile.userId },
              { user1Id: photo.profile.userId, user2Id: session.userId },
            ],
          },
          select: { id: true },
        }),
        prisma.interest.findFirst({
          where: {
            status: "ACCEPTED",
            OR: [
              { senderId: session.userId, receiverId: photo.profile.userId },
              { senderId: photo.profile.userId, receiverId: session.userId },
            ],
          },
          select: { id: true },
        }),
      ]);

      if (blocked) {
        return jsonError("You are not authorized to view this profile photo.", 403);
      }

      const isMutualMatch = Boolean(matchRecord || acceptedInterest);
      const hasUnlock = Boolean(unlockRecord);

      if (!hasUnlock && !isMutualMatch) {
        return jsonError("Unlock this full profile to view protected photographs.", 403);
      }

      if (
        (photo.profile.photoVisibility === "CONNECTED_ONLY" ||
          photo.profile.photoVisibility === "BLURRED") &&
        !isMutualMatch
      ) {
        return jsonError(
          "This member restricts full photographs to mutually accepted matches.",
          403
        );
      }
    }

    const buffer = decodeStoredProfilePhoto(photo.imageData, photo.mimeType);
    if (!buffer) {
      return jsonError("Stored profile photo could not be decoded.", 404);
    }

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        ...NO_STORE_HEADERS,
        "Content-Type": photo.mimeType,
        "Content-Disposition": "inline",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }
);

export const PATCH = withApiAuth<{ params: Promise<{ id: string }> }>(
  async (req, { params }, { session }) => {
    const { id } = await params;

    const existing = await prisma.profilePhoto.findUnique({
      where: { id },
      select: {
        id: true,
        profileId: true,
        profile: { select: { userId: true } },
      },
    });

    if (!existing) {
      return jsonError("Profile photo not found.", 404);
    }

    if (existing.profile.userId !== session.userId) {
      return jsonError("You can only manage your own uploaded photos.", 403);
    }

    const contentType = req.headers.get("content-type")?.toLowerCase() || "";

    if (contentType.includes("multipart/form-data")) {
      let formData: FormData;
      try {
        formData = await req.formData();
      } catch {
        return jsonError("Unable to read replacement photo form data.", 400);
      }

      const fileEntry = formData.get("photo");
      if (!(fileEntry instanceof Blob)) {
        return jsonError("Please choose a replacement image file.", 400);
      }

      const validation = await validateProfilePhotoFile(fileEntry);
      if (!validation.ok) {
        return jsonError(validation.error, 400);
      }

      const updated = await prisma.profilePhoto.update({
        where: { id: existing.id },
        data: {
          url: `/api/profile/photo/${existing.id}`,
          imageData: validation.imageData,
          mimeType: validation.mimeType,
          fileName: validation.fileName,
          sizeBytes: validation.sizeBytes,
          width: validation.width,
          height: validation.height,
          isApproved: true,
        },
        select: SAFE_PHOTO_SELECT,
      });

      const photos = await prisma.profilePhoto.findMany({
        where: { profileId: existing.profileId },
        select: SAFE_PHOTO_SELECT,
        orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
      });

      return jsonSuccess({
        success: true,
        message: "Profile photo replaced successfully.",
        photo: updated,
        photos,
      });
    }

    const parsedBody = await parseSafeJsonObject(req, 4096);
    if (!parsedBody.ok) {
      return parsedBody.response;
    }

    if (parsedBody.data.isPrimary !== true) {
      return jsonError("Specify isPrimary: true to set primary photo, or send a replacement file.", 400);
    }

    await prisma.$transaction(async (tx) => {
      await tx.profilePhoto.updateMany({
        where: { profileId: existing.profileId },
        data: { isPrimary: false },
      });
      await tx.profilePhoto.update({
        where: { id: existing.id },
        data: { isPrimary: true },
      });
    });

    const photos = await prisma.profilePhoto.findMany({
      where: { profileId: existing.profileId },
      select: SAFE_PHOTO_SELECT,
      orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
    });

    return jsonSuccess({
      success: true,
      message: "Primary profile photo updated.",
      photos,
    });
  }
);

export const DELETE = withApiAuth<{ params: Promise<{ id: string }> }>(
  async (_req, { params }, { session }) => {
    const { id } = await params;

    const existing = await prisma.profilePhoto.findUnique({
      where: { id },
      select: {
        id: true,
        profileId: true,
        isPrimary: true,
        profile: { select: { userId: true } },
      },
    });

    if (!existing) {
      return jsonError("Profile photo not found.", 404);
    }

    if (existing.profile.userId !== session.userId) {
      return jsonError("You can only delete your own uploaded photos.", 403);
    }

    await prisma.$transaction(async (tx) => {
      await tx.profilePhoto.delete({
        where: { id: existing.id },
      });

      if (existing.isPrimary) {
        const nextPhoto = await tx.profilePhoto.findFirst({
          where: { profileId: existing.profileId },
          orderBy: { createdAt: "asc" },
          select: { id: true },
        });
        if (nextPhoto) {
          await tx.profilePhoto.update({
            where: { id: nextPhoto.id },
            data: { isPrimary: true },
          });
        }
      }
    });

    const photos = await prisma.profilePhoto.findMany({
      where: { profileId: existing.profileId },
      select: SAFE_PHOTO_SELECT,
      orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
    });

    return jsonSuccess({
      success: true,
      message: "Profile photo removed.",
      photos,
    });
  }
);
