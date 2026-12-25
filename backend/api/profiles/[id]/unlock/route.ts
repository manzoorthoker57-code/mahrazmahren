import { jsonError, jsonSuccess, withApiAuth } from "@backend/lib/api-auth";
import { unlockProfileWithCredit } from "@backend/lib/credit-unlock";

export const POST = withApiAuth<{ params: Promise<{ id: string }> }>(
  async (_req, { params }, { session }) => {
    const { id } = await params;
    const result = await unlockProfileWithCredit(session.userId, id);

    if (!result.ok) {
      return jsonError(result.error, result.status, {
        "X-Unlock-Error-Code": result.code,
      });
    }

    return jsonSuccess({
      success: true,
      alreadyUnlocked: result.alreadyUnlocked,
      creditsRemaining: result.creditsRemaining,
      message: result.alreadyUnlocked
        ? `You already have permanent access to ${result.targetProfileName}'s full profile (0 credits deducted).`
        : `1 credit used! ${result.targetProfileName}'s full profile is now permanently unlocked. Remaining credits: ${result.creditsRemaining}.`,
    });
  },
  {
    rateLimit: {
      prefix: "profile-credit-unlock",
      maxRequests: 30,
      windowMs: 60 * 1000,
      errorMessage: "Too many profile unlock requests. Please slow down.",
    },
  }
);
