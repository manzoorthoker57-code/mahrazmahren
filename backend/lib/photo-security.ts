import { revalidatePath } from "next/cache";
import { prisma } from "@backend/lib/prisma";
import {
  decodeScreenshotDataUrl,
  detectImageMimeFromBytes,
  type AllowedScreenshotMime,
} from "@backend/lib/payment-security";

export const ALLOWED_PROFILE_PHOTO_MIMES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const MIN_PROFILE_PHOTO_BYTES = 100;
export const MAX_PROFILE_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB max per image
export const MIN_PROFILE_PHOTO_DIMENSION = 100;
export const MAX_PROFILE_PHOTO_DIMENSION = 6000;
export const MAX_PHOTOS_PER_PROFILE = 6;

export interface ImageDimensions {
  width: number;
  height: number;
}

export type ValidatedPhotoResult =
  | {
      ok: true;
      mimeType: AllowedScreenshotMime;
      fileName: string | null;
      sizeBytes: number;
      width: number;
      height: number;
      imageData: string;
    }
  | { ok: false; error: string };

export function buildVersionedPhotoUrl(photoId: string): string {
  return `/api/profile/photo/${photoId}?v=${Date.now()}`;
}

function sanitizePhotoFileName(rawName?: string | null): string | null {
  if (!rawName) return null;
  const base = rawName.split(/[\\/]/).pop() || "";
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
  return cleaned || null;
}

/** Extracts pixel width and height directly from verified PNG, JPEG, or WebP binary headers. */
export function parseImageDimensions(
  bytes: Buffer,
  mimeType: AllowedScreenshotMime
): ImageDimensions | null {
  if (mimeType === "image/png") {
    if (bytes.length < 24) return null;
    if (bytes.toString("ascii", 12, 16) !== "IHDR") return null;
    const width = bytes.readUInt32BE(16);
    const height = bytes.readUInt32BE(20);
    return width > 0 && height > 0 ? { width, height } : null;
  }

  if (mimeType === "image/jpeg") {
    let offset = 2;
    while (offset + 4 < bytes.length) {
      if (bytes[offset] !== 0xff) {
        offset++;
        continue;
      }
      const marker = bytes[offset + 1];
      if (marker === 0xd8 || marker === 0xd9 || marker === 0x00 || (marker >= 0xd0 && marker <= 0xd7)) {
        offset += 2;
        continue;
      }
      if (marker === 0xda) break;
      if (offset + 4 > bytes.length) break;
      const segmentLength = bytes.readUInt16BE(offset + 2);
      if (segmentLength < 2) break;

      const isSofMarker =
        (marker >= 0xc0 && marker <= 0xc3) ||
        (marker >= 0xc5 && marker <= 0xc7) ||
        (marker >= 0xc9 && marker <= 0xcb) ||
        (marker >= 0xcd && marker <= 0xcf);

      if (isSofMarker) {
        if (offset + 9 > bytes.length) return null;
        const height = bytes.readUInt16BE(offset + 5);
        const width = bytes.readUInt16BE(offset + 7);
        return width > 0 && height > 0 ? { width, height } : null;
      }

      offset += 2 + segmentLength;
    }
    return null;
  }

  if (mimeType === "image/webp") {
    if (bytes.length < 30) return null;
    const chunk = bytes.toString("ascii", 12, 16);
    if (chunk === "VP8X") {
      const width = 1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16));
      const height = 1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16));
      return width > 0 && height > 0 ? { width, height } : null;
    }
    if (chunk === "VP8 " && bytes[23] === 0x9d && bytes[24] === 0x01 && bytes[25] === 0x2a) {
      const width = bytes.readUInt16LE(26) & 0x3fff;
      const height = bytes.readUInt16LE(28) & 0x3fff;
      return width > 0 && height > 0 ? { width, height } : null;
    }
    if (chunk === "VP8L" && bytes[20] === 0x2f) {
      const bits = bytes.readUInt32LE(21);
      const width = (bits & 0x3fff) + 1;
      const height = ((bits >> 14) & 0x3fff) + 1;
      return width > 0 && height > 0 ? { width, height } : null;
    }
    return null;
  }

  return null;
}

/** Validates uploaded profile photo bytes, MIME type, file size (up to 5 MB), and pixel dimensions. */
export function validateProfilePhotoBuffer(
  buffer: Buffer,
  rawName?: string | null
): ValidatedPhotoResult {
  if (buffer.length < MIN_PROFILE_PHOTO_BYTES) {
    return { ok: false, error: "Selected image is empty or corrupted." };
  }
  if (buffer.length > MAX_PROFILE_PHOTO_BYTES) {
    return { ok: false, error: "Profile photo must be 5 MB or smaller." };
  }

  const detectedMime = detectImageMimeFromBytes(buffer);
  if (
    !detectedMime ||
    !(ALLOWED_PROFILE_PHOTO_MIMES as readonly string[]).includes(detectedMime)
  ) {
    return {
      ok: false,
      error: "Only valid JPG, JPEG, PNG, or WEBP profile images are accepted.",
    };
  }

  const dimensions = parseImageDimensions(buffer, detectedMime);
  if (!dimensions) {
    return {
      ok: false,
      error: "Could not verify image dimensions. Please choose another JPG, PNG, or WEBP image.",
    };
  }

  if (
    dimensions.width < MIN_PROFILE_PHOTO_DIMENSION ||
    dimensions.height < MIN_PROFILE_PHOTO_DIMENSION
  ) {
    return {
      ok: false,
      error: `Profile photo must be at least ${MIN_PROFILE_PHOTO_DIMENSION}x${MIN_PROFILE_PHOTO_DIMENSION} pixels.`,
    };
  }

  if (
    dimensions.width > MAX_PROFILE_PHOTO_DIMENSION ||
    dimensions.height > MAX_PROFILE_PHOTO_DIMENSION
  ) {
    return {
      ok: false,
      error: `Profile photo dimensions cannot exceed ${MAX_PROFILE_PHOTO_DIMENSION}x${MAX_PROFILE_PHOTO_DIMENSION} pixels.`,
    };
  }

  return {
    ok: true,
    mimeType: detectedMime,
    fileName: sanitizePhotoFileName(rawName),
    sizeBytes: buffer.length,
    width: dimensions.width,
    height: dimensions.height,
    imageData: `data:${detectedMime};base64,${buffer.toString("base64")}`,
  };
}

/** Validates uploaded profile photo Blob/File up to 5 MB cleanly. */
export async function validateProfilePhotoFile(
  file: Blob & { name?: string }
): Promise<ValidatedPhotoResult> {
  if (file.size < MIN_PROFILE_PHOTO_BYTES) {
    return { ok: false, error: "Selected image is empty or corrupted." };
  }
  if (file.size > MAX_PROFILE_PHOTO_BYTES) {
    return { ok: false, error: "Profile photo must be 5 MB or smaller." };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  return validateProfilePhotoBuffer(buffer, file.name);
}

/** Reassembles and validates a multi-chunk uploaded photo stored temporarily in PhotoUploadChunk. */
export async function assembleChunkedPhotoUpload(
  userId: string,
  uploadId: string
): Promise<ValidatedPhotoResult> {
  const chunks = await prisma.photoUploadChunk.findMany({
    where: { userId, uploadId },
    orderBy: { chunkIndex: "asc" },
  });

  if (chunks.length === 0) {
    return { ok: false, error: "Upload session expired or not found. Please retry uploading." };
  }

  const expectedTotal = chunks[0].totalChunks;
  if (expectedTotal < 1 || chunks.length !== expectedTotal) {
    return {
      ok: false,
      error: "Uploaded photo chunks are incomplete. Please select your image and try again.",
    };
  }

  for (let i = 0; i < chunks.length; i++) {
    if (chunks[i].chunkIndex !== i) {
      return { ok: false, error: "Uploaded photo chunks are out of order." };
    }
  }

  const buffers = chunks.map((c) => Buffer.from(c.chunkBase64, "base64"));
  const combined = Buffer.concat(buffers);

  await prisma.photoUploadChunk.deleteMany({
    where: {
      OR: [
        { userId, uploadId },
        { createdAt: { lt: new Date(Date.now() - 60 * 60 * 1000) } },
      ],
    },
  });

  return validateProfilePhotoBuffer(combined, chunks[0].fileName);
}

export function decodeStoredProfilePhoto(dataUrl: string, expectedMime: string): Buffer | null {
  return decodeScreenshotDataUrl(dataUrl, expectedMime);
}

/**
 * Shared authorization predicate for profile photo visibility across Home, Discover, and photo streaming.
 * Enforces blocks, ownership, admin moderation, mutual matches, paid profile unlocks, and photoVisibility.
 */
export function canViewerSeeProfilePhoto(params: {
  isSelf: boolean;
  isAdmin: boolean;
  isBlocked: boolean;
  isUnlocked: boolean;
  isMutual: boolean;
  photoVisibility?: string | null;
  isPrimaryPhoto?: boolean;
}): boolean {
  if (params.isBlocked) return false;
  if (params.isSelf || params.isAdmin || params.isMutual) return true;
  if (params.photoVisibility === "EVERYONE") {
    // Public setting exposes ONLY the single primary profile photo on public/discovery cards unless unlocked.
    return params.isPrimaryPhoto !== false || params.isUnlocked;
  }
  if (!params.isUnlocked) return false;
  return (params.photoVisibility || "ALL_MEMBERS") === "ALL_MEMBERS";
}

/** Invalidates SSR route caches cleanly after photo upload, primary switch, replacement, or deletion. */
export function revalidateProfilePhotoPaths(profileId?: string): void {
  try {
    revalidatePath("/");
    revalidatePath("/discover");
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/profile/wizard");
    if (profileId) {
      revalidatePath(`/profiles/${profileId}`);
    }
  } catch {
    // No-op when invoked outside Next.js request context (e.g., CLI unit tests).
  }
}
