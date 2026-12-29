import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@backend/lib/prisma";
import {
  jsonError,
  jsonSuccess,
  parseSafeJsonObject,
  withApiAuth,
} from "@backend/lib/api-auth";
import { BRAND_NAME } from "@frontend/lib/brand";

const SUPER_ADMIN_ONLY = ["SUPER_ADMIN"] as const;

const sendCreditsSchema = z
  .object({
    userId: z.string().trim().min(1, "Please select a customer."),
    credits: z.coerce
      .number()
      .int("Credits must be a whole number.")
      .min(1, "Credits must be at least 1.")
      .max(1000, "Maximum 1,000 credits can be sent in one transaction."),
    reason: z
      .string()
      .trim()
      .max(240, "Reason must not exceed 240 characters.")
      .optional(),
    idempotencyKey: z
      .string()
      .trim()
      .min(8, "Missing transaction confirmation key.")
      .max(80, "Invalid transaction confirmation key."),
  })
  .strict();

export const GET = withApiAuth(
  async (req) => {
    const url = new URL(req.url);
    const q = (url.searchParams.get("q") || "").trim();
    const digitsOnly = q.replace(/\D/g, "");

    const whereClause: Prisma.UserWhereInput =
      q.length > 0
        ? {
            OR: [
              { fullName: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
              { phone: { contains: q, mode: "insensitive" } },
              ...(digitsOnly.length >= 4
                ? [{ phone: { contains: digitsOnly } }]
                : []),
            ],
          }
        : {};

    const [customers, transactions] = await Promise.all([
      prisma.user.findMany({
        where: whereClause,
        select: {
          id: true,
          fullName: true,
          email: true,
          countryCode: true,
          phone: true,
          role: true,
          status: true,
          profileCreditsAvailable: true,
          profileCreditsPurchased: true,
          createdAt: true,
        },
        orderBy: [{ createdAt: "desc" }],
        take: 25,
      }),
      prisma.creditLedgerEntry.findMany({
        where: {
          OR: [
            { entryType: "ADMIN_FREE_CREDIT" },
            { entryType: "PURCHASE_CREDIT" },
            { createdByAdminId: { not: null } },
          ],
        },
        select: {
          id: true,
          userId: true,
          entryType: true,
          delta: true,
          balanceAfter: true,
          description: true,
          createdAt: true,
          user: {
            select: {
              id: true,
              fullName: true,
              email: true,
              phone: true,
              countryCode: true,
            },
          },
          createdByAdmin: {
            select: {
              id: true,
              fullName: true,
              email: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 40,
      }),
    ]);

    return jsonSuccess({ customers, transactions });
  },
  { roles: SUPER_ADMIN_ONLY }
);

export const POST = withApiAuth(
  async (req, _ctx, { session, ip }) => {
    const parsedBody = await parseSafeJsonObject(req, 4096);
    if (!parsedBody.ok) {
      return parsedBody.response;
    }

    const validated = sendCreditsSchema.parse(parsedBody.data);

    const targetUser = await prisma.user.findUnique({
      where: { id: validated.userId },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        countryCode: true,
        status: true,
        profileCreditsAvailable: true,
        profileCreditsPurchased: true,
      },
    });

    if (!targetUser) {
      return jsonError("Selected customer account was not found.", 404);
    }

    if (targetUser.status === "DELETION_REQUESTED") {
      return jsonError(
        "Cannot send credits to an account pending deletion.",
        400
      );
    }

    const description = validated.reason
      ? `Free Admin Credit: ${validated.reason}`
      : `Free Admin Credit (+${validated.credits} profile credit${validated.credits === 1 ? "" : "s"})`;

    try {
      const result = await prisma.$transaction(async (tx) => {
        // Only increment available credits — keep profileCreditsPurchased strictly for paid purchases
        const updatedUser = await tx.user.update({
          where: { id: targetUser.id },
          data: {
            profileCreditsAvailable: { increment: validated.credits },
          },
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            countryCode: true,
            status: true,
            profileCreditsAvailable: true,
            profileCreditsPurchased: true,
          },
        });

        const ledgerEntry = await tx.creditLedgerEntry.create({
          data: {
            userId: targetUser.id,
            entryType: "ADMIN_FREE_CREDIT",
            delta: validated.credits,
            balanceAfter: updatedUser.profileCreditsAvailable,
            description,
            idempotencyKey: validated.idempotencyKey,
            createdByAdminId: session.userId,
          },
          select: {
            id: true,
            userId: true,
            entryType: true,
            delta: true,
            balanceAfter: true,
            description: true,
            createdAt: true,
            user: {
              select: {
                id: true,
                fullName: true,
                email: true,
                phone: true,
                countryCode: true,
              },
            },
            createdByAdmin: {
              select: {
                id: true,
                fullName: true,
                email: true,
              },
            },
          },
        });

        await tx.adminAuditLog.create({
          data: {
            adminId: session.userId,
            action: "ADMIN_FREE_CREDITS_GRANTED",
            targetResource: targetUser.id,
            ipAddress: ip,
            details: `Super Admin ${session.fullName} issued +${validated.credits} FREE credit(s) (ADMIN_FREE_CREDIT, no payment) to ${targetUser.fullName} (${targetUser.email}). Balance: ${targetUser.profileCreditsAvailable} → ${updatedUser.profileCreditsAvailable}.${validated.reason ? ` Reason: ${validated.reason}` : ""}`,
          },
        });

        await tx.notification.create({
          data: {
            userId: targetUser.id,
            type: "CREDITS_ADDED",
            title: "Free Profile Credits Added!",
            message: `You received ${validated.credits} free profile credit${validated.credits === 1 ? "" : "s"} from ${BRAND_NAME}. Updated balance: ${updatedUser.profileCreditsAvailable}.${validated.reason ? ` Reason: ${validated.reason}` : ""}`,
            link: "/dashboard/credits",
          },
        });

        return { updatedUser, ledgerEntry };
      });

      try {
        revalidatePath("/dashboard");
        revalidatePath("/dashboard/credits");
        revalidatePath("/admin");
      } catch {
        // Non-fatal outside active Next.js request context (e.g. unit tests)
      }

      return jsonSuccess(
        {
          success: true,
          message: `Sent ${validated.credits} free credit${validated.credits === 1 ? "" : "s"} to ${result.updatedUser.fullName}. New balance: ${result.updatedUser.profileCreditsAvailable}.`,
          customer: result.updatedUser,
          transaction: result.ledgerEntry,
        },
        201
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        return jsonError(
          "This credit transaction has already been processed (duplicate prevented).",
          409
        );
      }
      throw error;
    }
  },
  { roles: SUPER_ADMIN_ONLY }
);
