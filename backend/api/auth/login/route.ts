import crypto from "crypto";
import { after } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@backend/lib/prisma";
import { createSession } from "@backend/lib/auth";
import { rateLimit } from "@backend/lib/rate-limit";
import {
  jsonError,
  jsonSuccess,
  parseSafeJsonObject,
  withPublicApi,
} from "@backend/lib/api-auth";

const loginSchema = z
  .object({
    email: z.string().trim().min(1, "Email or mobile number is required").max(254).optional(),
    identifier: z.string().trim().min(1, "Email or mobile number is required").max(254).optional(),
    password: z.string().min(1, "Password is required").max(128, "Password is too long"),
  })
  .strict()
  .refine((data) => Boolean(data.email || data.identifier), {
    message: "Please enter your email address or mobile number",
    path: ["email"],
  });

const EMAIL_CHECK_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeLoginIdentifier(raw: string):
  | { type: "email"; value: string }
  | { type: "phone"; candidates: string[] }
  | null {
  const trimmed = raw.trim();
  if (trimmed.includes("@")) {
    const lower = trimmed.toLowerCase();
    return EMAIL_CHECK_REGEX.test(lower) ? { type: "email", value: lower } : null;
  }

  const digits = trimmed.replace(/[\s\-()]/g, "").replace(/^\+/, "");
  if (!/^\d{7,15}$/.test(digits)) return null;

  const candidates = new Set<string>([digits]);
  if (digits.length > 10 && digits.startsWith("91")) {
    candidates.add(digits.slice(2));
  }
  if (digits.length > 10) {
    candidates.add(digits.slice(-10));
  }
  return { type: "phone", candidates: Array.from(candidates) };
}

export const POST = withPublicApi(
  async (req) => {
    const parsedBody = await parseSafeJsonObject(req);
    if (!parsedBody.ok) {
      return parsedBody.response;
    }

    const validated = loginSchema.parse(parsedBody.data);
    const rawIdentifier = (validated.email ?? validated.identifier ?? "").trim();
    const parsedId = normalizeLoginIdentifier(rawIdentifier);
    if (!parsedId) {
      return jsonError("Please enter a valid email address or mobile number.", 400);
    }

    const rateKeySource =
      parsedId.type === "email" ? parsedId.value : parsedId.candidates[0];
    const idHash = crypto.createHash("sha256").update(rateKeySource).digest("hex");
    const emailLimiter = rateLimit(`login_email_${idHash}`, 10, 5 * 60 * 1000);
    if (!emailLimiter.success) {
      return jsonError(
        "Too many login attempts for this account. Please wait a few minutes.",
        429,
        { "Retry-After": "300" }
      );
    }

    const user =
      parsedId.type === "email"
        ? await prisma.user.findUnique({
            where: { email: parsedId.value },
            select: {
              id: true,
              email: true,
              fullName: true,
              role: true,
              status: true,
              passwordHash: true,
            },
          })
        : await prisma.user.findFirst({
            where: { phone: { in: parsedId.candidates } },
            orderBy: { createdAt: "desc" },
            select: {
              id: true,
              email: true,
              fullName: true,
              role: true,
              status: true,
              passwordHash: true,
            },
          });

    if (!user) {
      return jsonError(
        "Invalid email/mobile number or password. Please verify your credentials.",
        401
      );
    }

    const BLOCKED_STATUS_MESSAGES: Record<string, string> = {
      REJECTED: "Your account is not permitted to sign in. Please contact support.",
      SUSPENDED: "This account has been suspended for safety review. Please contact support.",
      DEACTIVATED: "This account has been deactivated. Please contact support to reactivate.",
      DELETION_REQUESTED: "This account is pending deletion and cannot be signed into.",
    };

    const blockedMessage = BLOCKED_STATUS_MESSAGES[user.status];
    if (blockedMessage) {
      return jsonError(blockedMessage, 403);
    }

    const passwordMatches = await bcrypt.compare(validated.password, user.passwordHash);
    if (!passwordMatches) {
      return jsonError(
        "Invalid email/mobile number or password. Please verify your credentials.",
        401
      );
    }

    // Automatically activate legacy PENDING_APPROVAL accounts on valid login
    if (user.status === "PENDING_APPROVAL") {
      await prisma.user.update({
        where: { id: user.id },
        data: { status: "ACTIVE" },
        select: { id: true },
      });
    }

    await createSession({
      id: user.id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
    });

    const recordLastLogin = async () => {
      try {
        await prisma.user.update({
          where: { id: user.id },
          data: { lastLoginAt: new Date() },
          select: { id: true },
        });
      } catch {
        // Non-fatal metadata timestamp error
      }
    };

    try {
      after(recordLastLogin);
    } catch {
      void recordLastLogin();
    }

    return jsonSuccess({
      success: true,
      message: `Welcome back, ${user.fullName}!`,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
      },
    });
  },
  {
    rateLimit: {
      prefix: "login_ip",
      maxRequests: 10,
      windowMs: 60 * 1000,
      errorMessage: "Too many login attempts. Please wait 1 minute before trying again.",
    },
  }
);
