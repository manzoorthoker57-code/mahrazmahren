import { z } from "zod";
import { prisma } from "@backend/lib/prisma";
import { jsonSuccess, parseSafeJsonObject, withApiAuth } from "@backend/lib/api-auth";

const notificationPrefsSchema = z
  .object({
    emailAlerts: z.boolean(),
    interestAlerts: z.boolean(),
    messageAlerts: z.boolean(),
    matchAlerts: z.boolean(),
    marketingEmails: z.boolean().optional(),
  })
  .strict();

export const PUT = withApiAuth(async (req, _ctx, { session }) => {
  const parsedBody = await parseSafeJsonObject(req);
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  const prefs = notificationPrefsSchema.parse(parsedBody.data);

  const preferences = await prisma.notificationPreference.upsert({
    where: { userId: session.userId },
    create: {
      userId: session.userId,
      emailAlerts: prefs.emailAlerts,
      interestAlerts: prefs.interestAlerts,
      messageAlerts: prefs.messageAlerts,
      matchAlerts: prefs.matchAlerts,
      marketingEmails: prefs.marketingEmails ?? false,
    },
    update: {
      emailAlerts: prefs.emailAlerts,
      interestAlerts: prefs.interestAlerts,
      messageAlerts: prefs.messageAlerts,
      matchAlerts: prefs.matchAlerts,
      ...(prefs.marketingEmails !== undefined
        ? { marketingEmails: prefs.marketingEmails }
        : {}),
    },
  });

  return jsonSuccess({
    success: true,
    message: "Notification preferences saved successfully.",
    preferences,
  });
});
