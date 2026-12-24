import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@backend/lib/prisma";
import {
  jsonError,
  jsonSuccess,
  parseSafeJsonObject,
  withPublicApi,
} from "@backend/lib/api-auth";

const resetSchema = z
  .object({
    token: z.string().trim().min(1, "Token is required").max(256),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(72, "Password must not exceed 72 characters")
      .refine((val) => Buffer.byteLength(val, "utf8") <= 72, {
        message: "Password must not exceed 72 UTF-8 bytes",
      })
      .refine((val) => /[A-Z]/.test(val), {
        message: "Password must contain at least one uppercase letter",
      })
      .refine((val) => /[a-z]/.test(val), {
        message: "Password must contain at least one lowercase letter",
      })
      .refine((val) => /\d/.test(val), {
        message: "Password must contain at least one number",
      })
      .refine((val) => /[^A-Za-z0-9]/.test(val), {
        message: "Password must contain at least one special character",
      }),
    confirmPassword: z.string().min(8).max(72),
  })
  .strict()
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const POST = withPublicApi(
  async (req) => {
    const parsedBody = await parseSafeJsonObject(req);
    if (!parsedBody.ok) {
      return parsedBody.response;
    }

    const { token, password } = resetSchema.parse(parsedBody.data);

    const resetRecord = await prisma.passwordResetToken.findUnique({
      where: { token },
    });

    if (!resetRecord || resetRecord.used || resetRecord.expires < new Date()) {
      return jsonError(
        "This password reset link is invalid or has expired. Please request a new one.",
        400
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await prisma.$transaction([
      prisma.user.update({
        where: { email: resetRecord.email },
        data: { passwordHash },
      }),
      prisma.passwordResetToken.update({
        where: { id: resetRecord.id },
        data: { used: true },
      }),
      prisma.session.deleteMany({
        where: { user: { email: resetRecord.email } },
      }),
    ]);

    return jsonSuccess({
      success: true,
      message: "Password has been successfully reset. Please log in with your new credentials.",
    });
  },
  {
    rateLimit: {
      prefix: "reset_pwd",
      maxRequests: 5,
      windowMs: 60 * 1000,
      errorMessage: "Too many reset attempts. Please wait a minute.",
    },
  }
);
