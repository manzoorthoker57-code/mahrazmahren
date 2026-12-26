import crypto from "crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import jwt from "jsonwebtoken";
import { prisma, SAFE_PHOTO_SELECT } from "./prisma";

const DEV_FALLBACK_JWT_SECRET = "mahraz-mahren-super-secret-jwt-key-2026-kashmiriyat";
const SESSION_COOKIE_NAME = "mm_session";

function getJwtSecret(): string {
  const envSecret = process.env.JWT_SECRET;
  if (process.env.NODE_ENV === "production") {
    if (!envSecret || envSecret.length < 32) {
      throw new Error("JWT_SECRET must be configured with at least 32 characters in production.");
    }
    return envSecret;
  }
  return envSecret || DEV_FALLBACK_JWT_SECRET;
}

export interface SessionPayload {
  userId: string;
  email: string;
  role: string;
  fullName: string;
}

export async function createSession(user: { id: string; email: string; role: string; fullName: string }) {
  const token = jwt.sign(
    {
      userId: user.id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
    },
    getJwtSecret(),
    { expiresIn: "7d", algorithm: "HS256", jwtid: crypto.randomUUID() }
  );

  const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  // Store session in DB and resolve request cookies concurrently to minimize login latency
  const [, cookieStore] = await Promise.all([
    prisma.session.create({
      data: {
        sessionToken: token,
        userId: user.id,
        expires,
      },
    }),
    cookies(),
  ]);
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    expires,
    path: "/",
  });

  return token;
}

const requestCache =
  typeof cache === "function"
    ? cache
    : <T extends (...args: never[]) => unknown>(fn: T): T => fn;

export const getSession = requestCache(async (): Promise<SessionPayload | null> => {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

    if (!token) return null;

    const decoded = jwt.verify(token, getJwtSecret(), {
      algorithms: ["HS256"],
    }) as SessionPayload;

    if (!decoded?.userId) return null;

    // Fetch session expiration and live user state in parallel to avoid sequential Prisma relation hops.
    const [dbSession, liveUser] = await Promise.all([
      prisma.session.findUnique({
        where: { sessionToken: token },
        select: {
          expires: true,
          userId: true,
        },
      }),
      prisma.user.findUnique({
        where: { id: decoded.userId },
        select: {
          id: true,
          status: true,
          role: true,
          email: true,
          fullName: true,
        },
      }),
    ]);

    if (
      !dbSession ||
      !liveUser ||
      dbSession.userId !== liveUser.id ||
      dbSession.expires < new Date() ||
      liveUser.status !== "ACTIVE"
    ) {
      return null;
    }

    return {
      userId: liveUser.id,
      email: liveUser.email,
      role: liveUser.role,
      fullName: liveUser.fullName,
    };
  } catch {
    return null;
  }
});

export async function clearSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (token) {
    try {
      await prisma.session.deleteMany({
        where: { sessionToken: token },
      });
    } catch {
      // ignore
    }
  }

  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentUser() {
  const session = await getSession();
  if (!session) return null;

  return await prisma.user.findUnique({
    where: { id: session.userId },
    include: {
      profile: {
        include: {
          photos: {
            select: SAFE_PHOTO_SELECT,
            orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
          },
          partnerPreference: true,
        },
      },
      subscription: {
        include: { plan: true },
      },
    },
  });
}

export function calculateAge(dob: Date): number {
  const today = new Date();
  let age = today.getUTCFullYear() - dob.getUTCFullYear();
  const m = today.getUTCMonth() - dob.getUTCMonth();
  if (m < 0 || (m === 0 && today.getUTCDate() < dob.getUTCDate())) {
    age--;
  }
  return age;
}
