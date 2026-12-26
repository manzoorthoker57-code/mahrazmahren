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
    email: z.string().trim().toLowerCase().email("Please enter a valid email address"),
    password: z.string().min(1, "Password is required").max(128, "Password is too long"),
  })
  .strict();

export const POST = withPublicApi(
  async (req) => {
    const parsedBody = await parseSafeJsonObject(req);
    if (!parsedBody.ok) {
      return parsedBody.response;
    }

    const validated = loginSchema.parse(parsedBody.data);

    const emailHash = crypto.createHash("sha256").update(validated.email).digest("hex");
    const emailLimiter = rateLimit(`login_email_${emailHash}`, 10, 5 * 60 * 1000);
    if (!emailLimiter.success) {
      return jsonError(
        "Too many login attempts for this account. Please wait a few minutes.",
        429,
        { "Retry-After": "300" }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: validated.email },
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
      return jsonError("Invalid email or password. Please verify your credentials.", 401);
    }

    const NON_ACTIVE_STATUS_MESSAGES: Record<string, string> = {
      PENDING_APPROVAL:
        "Your account is awaiting administrator verification and approval. Please check back once approved.",
      REJECTED:
        "Your registration request was not approved by our verification team. Please contact support.",
      SUSPENDED: "This account has been suspended for safety review. Please contact support.",
      DEACTIVATED: "This account has been deactivated. Please contact support to reactivate.",
      DELETION_REQUESTED: "This account is pending deletion and cannot be signed into.",
    };

    const blockedMessage = NON_ACTIVE_STATUS_MESSAGES[user.status];
    if (blockedMessage) {
      return jsonError(blockedMessage, 403);
    }

    const passwordMatches = await bcrypt.compare(validated.password, user.passwordHash);
    if (!passwordMatches) {
      return jsonError("Invalid email or password. Please verify your credentials.", 401);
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
