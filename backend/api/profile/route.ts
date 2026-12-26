import { jsonError, jsonSuccess, parseSafeJsonObject, withApiAuth } from "@backend/lib/api-auth";
import {
  findForbiddenSelfEditKey,
  profileUpdateSchema,
} from "@backend/lib/profile-validation";
import {
  SelfProfileEditError,
  updateOwnEditableProfile,
} from "@backend/lib/profile-self-service";
import { getOwnEditableProfileByUserId } from "@backend/services/dashboard-data";

export const GET = withApiAuth(async (_req, _ctx, { session }) => {
  const data = await getOwnEditableProfileByUserId(session.userId);
  if (!data) {
    return jsonError("Account not found.", 404);
  }

  return jsonSuccess({
    profile: data.profile,
    user: data.user,
  });
});

export const PUT = withApiAuth(async (req, _ctx, { session }) => {
  const parsedBody = await parseSafeJsonObject(req, 32768);
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  const forbiddenKey = findForbiddenSelfEditKey(parsedBody.data);
  if (forbiddenKey) {
    return jsonError(
      `Forbidden: Account field "${forbiddenKey}" cannot be modified from Edit Profile.`,
      403
    );
  }

  const body = profileUpdateSchema.parse(parsedBody.data);

  try {
    const { updatedUser, updatedProfile } = await updateOwnEditableProfile(
      session.userId,
      body
    );

    return jsonSuccess({
      success: true,
      message: "Profile details updated and saved securely.",
      user: updatedUser,
      profile: updatedProfile,
    });
  } catch (error) {
    if (error instanceof SelfProfileEditError) {
      return jsonError(error.message, error.status);
    }
    throw error;
  }
});
