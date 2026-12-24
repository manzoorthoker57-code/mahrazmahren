import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@backend/lib/prisma";
import {
  jsonError,
  jsonSuccess,
  parseSafeJsonObject,
  withApiAuth,
} from "@backend/lib/api-auth";

const upgradeSchema = z
  .object({
    planSlug: z.string().trim().min(1, "Plan slug is required").max(80),
  })
  .strict();

function addMonthsUtc(start: Date, months: number): Date {
  const end = new Date(start);
  end.setUTCMonth(end.getUTCMonth() + Math.max(1, months));
  return end;
}

export const POST = withApiAuth(
  async (req, _ctx, { session }) => {
    const parsedBody = await parseSafeJsonObject(req);
    if (!parsedBody.ok) {
      return parsedBody.response;
    }

    const { planSlug } = upgradeSchema.parse(parsedBody.data);

    const plan = await prisma.subscriptionPlan.findUnique({
      where: { slug: planSlug },
    });

    if (!plan || !plan.isActive) {
      return jsonError("Selected membership plan was not found or is inactive.", 404);
    }

    const hasLivePaymentGateway = Boolean(
      process.env.RAZORPAY_KEY_SECRET || process.env.STRIPE_SECRET_KEY
    );

    if (
      plan.price > 0 &&
      process.env.NODE_ENV === "production" &&
      !hasLivePaymentGateway
    ) {
      return jsonError(
        "Online payment gateway is not configured for production upgrades yet.",
        402
      );
    }

    const startDate = new Date();
    const endDate = addMonthsUtc(startDate, plan.durationMonths);
    const transactionId = `KV_${crypto.randomBytes(6).toString("hex").toUpperCase()}`;

    const result = await prisma.$transaction(async (tx) => {
      const subscription = await tx.userSubscription.upsert({
        where: { userId: session.userId },
        create: {
          userId: session.userId,
          planId: plan.id,
          status: "ACTIVE",
          startDate,
          endDate,
        },
        update: {
          planId: plan.id,
          status: "ACTIVE",
          startDate,
          endDate,
        },
        include: { plan: true },
      });

      const payment = await tx.payment.create({
        data: {
          userId: session.userId,
          planId: plan.id,
          amount: plan.price,
          currency: plan.currency,
          status: "COMPLETED",
          provider: plan.price === 0 ? "FREE_TIER" : "MANUAL",
          transactionId,
        },
      });

      await tx.notification.create({
        data: {
          userId: session.userId,
          type: "SYSTEM",
          title: `${plan.name} Membership Active`,
          message: `Your ${plan.name} membership (${plan.durationMonths} months) is now active.`,
          link: "/dashboard",
        },
      });

      return { subscription, payment };
    });

    return jsonSuccess({
      success: true,
      message: `${plan.name} membership activated successfully.`,
      subscription: result.subscription,
      transactionId: result.payment.transactionId,
    });
  },
  {
    rateLimit: {
      prefix: "subscription_upgrade",
      maxRequests: 10,
      windowMs: 60 * 1000,
    },
  }
);
