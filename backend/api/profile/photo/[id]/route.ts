import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma, SAFE_PHOTO_SELECT } from "@backend/lib/prisma";
import { getSession } from "@backend/lib/auth";
import {
  ADMIN_ROLES,
  NO_STORE_HEADERS,
  jsonError,
  jsonSuccess,
  parseSafeJsonObject,
  withApiAuth,
  withPublicApi,
} from "@backend/lib/api-auth";
import {
  assembleChunkedPhotoUpload,
  buildVersionedPhotoUrl,
  canViewerSeeProfilePhoto,
  decodeStoredProfilePhoto,
  revalidateProfilePhotoPaths,
  validateProfilePhotoFile,
  type ValidatedPhotoResult,
} from "@backend/lib/photo-security";

const patchJsonSchema = z
  .object({
    isPrimary: z.boolean().optional(),
    uploadId: z
      .string()
      .trim()
      .regex(/^[a-zA-Z0-9_-]{8,64}$/)
      .optional(),
  })
  .strict();

function createBufferStream(buffer: Buffer): ReadableStream<Uint8Array> {
  const CHUNK_SIZE = 512 * 1024;
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (let offset = 0; offset < buffer.length; offset += CHUNK_SIZE) {
        const slice = buffer.subarray(offset, Math.min(offset + CHUNK_SIZE, buffer.length));
        controller.enqueue(new Uint8Array(slice));
      }
      controller.close();
    },
  });
}

export const GET = withPublicApi<{ params: Promise<{ id: string }> }>(
  async (_req, { params }) => {
    const { id } = await params;

    const [session, photo] = await Promise.all([
      getSession(),
      prisma.profilePhoto.findUnique({
        where: { id },
        select: {
          id: true,
          profileId: true,
          imageData: true,
          mimeType: true,
          isPrimary: true,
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
      }),
    ]);

    if (!photo || !photo.imageData || !photo.mimeType) {
      if (!session) {
        return jsonError("Unauthorized. Please sign in to continue.", 401);
      }
      return jsonError("Profile photo not found.", 404);
    }

    const isOwner = Boolean(session && photo.profile.userId === session.userId);
    const isAdmin = Boolean(
      session && (ADMIN_ROLES as readonly string[]).includes(session.role)
    );

    if (!isOwner && !isAdmin) {
      if (
        !photo.isApproved ||
        photo.profile.profileStatus !== "PUBLISHED" ||
        photo.profile.user.status !== "ACTIVE"
      ) {
        if (!session) {
          return jsonError("Unauthorized. Please sign in to continue.", 401);
        }
        return jsonError("You are not authorized to view this profile photo.", 403);
      }

      const isPublicPrimary =
        photo.profile.photoVisibility === "EVERYONE" && photo.isPrimary;

      if (isPublicPrimary) {
        if (session) {
          const blocked = await prisma.block.findFirst({
            where: {
              OR: [
                { blockerId: session.userId, blockedId: photo.profile.userId },
                { blockerId: photo.profile.userId, blockedId: session.userId },
              ],
            },
            select: { id: true },
          });
          if (blocked) {
            return jsonError("You are not authorized to view this profile photo.", 403);
          }
        }
      } else {
        if (!session) {
          return jsonError("Unauthorized. Please sign in to continue.", 401);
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

        const allowed = canViewerSeeProfilePhoto({
          isSelf: false,
          isAdmin: false,
          isBlocked: Boolean(blocked),
          isUnlocked: Boolean(unlockRecord),
          isMutual: Boolean(matchRecord || acceptedInterest),
          photoVisibility: photo.profile.photoVisibility,
          isPrimaryPhoto: photo.isPrimary,
        });

        if (!allowed) {
          return jsonError(
            photo.profile.photoVisibility === "CONNECTED_ONLY" ||
              photo.profile.photoVisibility === "BLURRED"
              ? "This member restricts full photographs to mutually accepted matches."
              : "Unlock this full profile to view protected photographs.",
            403
          );
        }
      }
    }

    const buffer = decodeStoredProfilePhoto(photo.imageData, photo.mimeType);
    if (!buffer) {
      return jsonError("Stored profile photo could not be decoded.", 404);
    }

    return new NextResponse(createBufferStream(buffer), {
      status: 200,
      headers: {
        ...NO_STORE_HEADERS,
        "Content-Type": photo.mimeType,
        "Content-Length": String(buffer.length),
        "Content-Disposition": "inline",
      },
    });
  },
  { checkOrigin: false }
);

export const PATCH = withApiAuth<{ params: Promise<{ id: string }> }>(
  async (req, { params }, { session }) => {
    const { id } = await params;

    const existing = await prisma.profilePhoto.findUnique({
      where: { id },
      select: {
        id: true,
        profileId: true,
        imageData: true,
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
    let replacementValidation: ValidatedPhotoResult | null = null;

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

      replacementValidation = await validateProfilePhotoFile(fileEntry);
    } else {
      const parsedBody = await parseSafeJsonObject(req, 4096);
      if (!parsedBody.ok) {
        return parsedBody.response;
      }

      const jsonInput = patchJsonSchema.parse(parsedBody.data);

      if (jsonInput.uploadId) {
        replacementValidation = await assembleChunkedPhotoUpload(
          session.userId,
          jsonInput.uploadId
        );
      } else if (jsonInput.isPrimary === true) {
        await prisma.$transaction(async (tx) => {
          await tx.profilePhoto.updateMany({
            where: { profileId: existing.profileId },
            data: { isPrimary: false },
          });
          await tx.profilePhoto.update({
            where: { id: existing.id },
            data: {
              isPrimary: true,
              ...(existing.imageData
                ? { url: buildVersionedPhotoUrl(existing.id) }
                : {}),
            },
          });
        });

        const photos = await prisma.profilePhoto.findMany({
          where: { profileId: existing.profileId },
          select: SAFE_PHOTO_SELECT,
          orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
        });

        revalidateProfilePhotoPaths(existing.profileId);

        return jsonSuccess({
          success: true,
          message: "Primary profile photo updated.",
          photos,
        });
      } else {
        return jsonError(
          "Specify isPrimary: true to set primary photo, or provide a replacement file.",
          400
        );
      }
    }

    if (!replacementValidation.ok) {
      return jsonError(replacementValidation.error, 400);
    }

    const updated = await prisma.profilePhoto.update({
      where: { id: existing.id },
      data: {
        url: buildVersionedPhotoUrl(existing.id),
        imageData: replacementValidation.imageData,
        mimeType: replacementValidation.mimeType,
        fileName: replacementValidation.fileName,
        sizeBytes: replacementValidation.sizeBytes,
        width: replacementValidation.width,
        height: replacementValidation.height,
        isApproved: true,
      },
      select: SAFE_PHOTO_SELECT,
    });

    const photos = await prisma.profilePhoto.findMany({
      where: { profileId: existing.profileId },
      select: SAFE_PHOTO_SELECT,
      orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
    });

    revalidateProfilePhotoPaths(existing.profileId);

    return jsonSuccess({
      success: true,
      message: "Profile photo replaced successfully.",
      photo: updated,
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
          select: { id: true, imageData: true },
        });
        if (nextPhoto) {
          await tx.profilePhoto.update({
            where: { id: nextPhoto.id },
            data: {
              isPrimary: true,
              ...(nextPhoto.imageData
                ? { url: buildVersionedPhotoUrl(nextPhoto.id) }
                : {}),
            },
          });
        }
      }
    });

    const photos = await prisma.profilePhoto.findMany({
      where: { profileId: existing.profileId },
      select: SAFE_PHOTO_SELECT,
      orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
    });

    revalidateProfilePhotoPaths(existing.profileId);

    return jsonSuccess({
      success: true,
      message: "Profile photo removed.",
      photos,
    });
  }
);
