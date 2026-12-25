import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

/** Safe member User projection excluding credential hashes and private contact info. */
export const SAFE_MEMBER_SELECT = {
  id: true,
  fullName: true,
  dateOfBirth: true,
  gender: true,
  currentCountry: true,
} as const;

/** Safe ProfilePhoto projection excluding large imageData blobs from metadata queries. */
export const SAFE_PHOTO_SELECT = {
  id: true,
  url: true,
  isPrimary: true,
  isApproved: true,
  caption: true,
  mimeType: true,
  fileName: true,
  sizeBytes: true,
  width: true,
  height: true,
  createdAt: true,
} as const;
