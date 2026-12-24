import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@backend/lib/prisma";
import { jsonSuccess, parseSafeJsonObject, withPublicApi } from "@backend/lib/api-auth";

const forgotSchema = z
  .object({
    email: z.string().trim().toLowerCase().email("Please enter a valid email address"),
  })
  .strict();

export const POST = withPublicApi(
  async (req) => {
    const parsedBody = await parseSafeJsonObject(req);
    if (!parsedBody.ok) {
      return parsedBody.response;
    }

    const { email } = forgotSchema.parse(parsedBody.data);

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, status: true },
    });

    if (!user || user.status !== "ACTIVE") {
      return jsonSuccess({
        success: true,
        message: "If an account matches that email, a password reset link has been dispatched.",
      });
    }

    await prisma.passwordResetToken.deleteMany({
      where: { email: user.email },
    });

    const resetToken = crypto.randomBytes(32).toString("hex");
    const expires = new Date(Date.now() + 60 * 60 * 1000);

    await prisma.passwordResetToken.create({
      data: {
        email: user.email,
        token: resetToken,
        expires,
        used: false,
      },
    });

    const resetUrl = `/reset-password?token=${resetToken}`;

    return jsonSuccess({
      success: true,
      message: "If an account matches that email, a password reset link has been dispatched.",
      debugUrl: process.env.NODE_ENV !== "production" ? resetUrl : undefined,
    });
  },
  {
    rateLimit: {
      prefix: "forgot",
      maxRequests: 5,
      windowMs: 60 * 1000,
      errorMessage: "Too many reset requests. Please wait a few minutes.",
    },
  }
);
