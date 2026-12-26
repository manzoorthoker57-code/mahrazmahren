import { z } from "zod";
import { prisma } from "@backend/lib/prisma";
import {
  jsonSuccess,
  parseSafeJsonObject,
  withApiAuth,
} from "@backend/lib/api-auth";
import { MAX_PROFILE_PHOTO_BYTES } from "@backend/lib/photo-security";

const chunkSchema = z
  .object({
    uploadId: z
      .string()
      .trim()
      .regex(/^[a-zA-Z0-9_-]{8,64}$/, "Invalid upload session identifier."),
    chunkIndex: z.number().int().min(0).max(9),
    totalChunks: z.number().int().min(1).max(10),
    totalBytes: z
      .number()
      .int()
      .min(1)
      .max(MAX_PROFILE_PHOTO_BYTES, "Profile photo must be 5 MB or smaller."),
    fileName: z.string().trim().max(120).optional().nullable(),
    mimeType: z.string().trim().max(64).optional().nullable(),
    chunkBase64: z.string().min(4).max(3_200_000),
  })
  .strict()
  .refine((d) => d.chunkIndex < d.totalChunks, {
    message: "Chunk index exceeds total chunks.",
  });

export const POST = withApiAuth(
  async (req, _ctx, { session }) => {
    const parsedBody = await parseSafeJsonObject(req, 3_600_000);
    if (!parsedBody.ok) {
      return parsedBody.response;
    }

    const body = chunkSchema.parse(parsedBody.data);

    await prisma.photoUploadChunk.upsert({
      where: {
        userId_uploadId_chunkIndex: {
          userId: session.userId,
          uploadId: body.uploadId,
          chunkIndex: body.chunkIndex,
        },
      },
      create: {
        userId: session.userId,
        uploadId: body.uploadId,
        chunkIndex: body.chunkIndex,
        totalChunks: body.totalChunks,
        fileName: body.fileName || null,
        mimeType: body.mimeType || null,
        totalBytes: body.totalBytes,
        chunkBase64: body.chunkBase64,
      },
      update: {
        totalChunks: body.totalChunks,
        fileName: body.fileName || null,
        mimeType: body.mimeType || null,
        totalBytes: body.totalBytes,
        chunkBase64: body.chunkBase64,
      },
    });

    if (body.chunkIndex === 0) {
      // Prune abandoned upload sessions older than 1 hour cleanly
      await prisma.photoUploadChunk
        .deleteMany({
          where: { createdAt: { lt: new Date(Date.now() - 60 * 60 * 1000) } },
        })
        .catch(() => null);
    }

    return jsonSuccess({ ok: true, chunkIndex: body.chunkIndex });
  },
  {
    rateLimit: {
      prefix: "profile_photo_chunk",
      maxRequests: 60,
      windowMs: 60 * 60 * 1000,
      errorMessage: "Too many photo upload chunks. Please wait before trying again.",
    },
  }
);
