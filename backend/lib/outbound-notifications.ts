import { after } from "next/server";
import nodemailer from "nodemailer";
import { Prisma } from "@prisma/client";
import { prisma } from "@backend/lib/prisma";
import { BRAND_NAME } from "@frontend/lib/brand";

export const DEFAULT_SUPER_ADMIN_EMAIL = "manzoorthoker57@gmail.com";
export const DEFAULT_ADMIN_PHONES = ["7006251055", "6006319966"] as const;

export interface OutboundEmailPayload {
  eventKey: string;
  eventType: string;
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface OutboundMobilePayload {
  eventKeyPrefix: string;
  eventType: string;
  message: string;
  phones?: readonly string[];
}

export interface DispatchOutcome {
  channel: "EMAIL" | "SMS" | "WHATSAPP";
  recipient: string;
  status: "SENT" | "SKIPPED_UNCONFIGURED" | "FAILED" | "DEDUPLICATED";
  provider: string;
  providerMsgId?: string | null;
  errorDetail?: string | null;
}

export interface EmailProviderConfig {
  configured: boolean;
  provider: "RESEND" | "SMTP" | "NONE";
  fromAddress: string;
  missingVars: string[];
  resendApiKey?: string;
  smtp?: {
    host: string;
    port: number;
    secure: boolean;
    user: string;
    pass: string;
  };
}

export interface MobileProviderConfig {
  configured: boolean;
  provider:
    | "TWILIO_WHATSAPP"
    | "WHATSAPP_CLOUD"
    | "TWILIO_SMS"
    | "FAST2SMS"
    | "MSG91"
    | "NONE";
  channel: "SMS" | "WHATSAPP";
  missingVars: string[];
  creds?: Record<string, string>;
}

export interface NotificationTestTransport {
  sendEmail?: (payload: OutboundEmailPayload) => Promise<{ id?: string } | void>;
  sendMobile?: (args: {
    phone: string;
    message: string;
    eventType: string;
  }) => Promise<{ id?: string; channel?: "SMS" | "WHATSAPP"; provider?: string } | void>;
}

function getGlobalTestTransport(): NotificationTestTransport | null {
  if (process.env.NODE_ENV === "production" || process.env.VERCEL === "1") {
    return null;
  }
  const holder = globalThis as typeof globalThis & {
    __kvTestNotificationTransport?: NotificationTestTransport | null;
  };
  return holder.__kvTestNotificationTransport ?? null;
}

export function setNotificationTestTransport(transport: NotificationTestTransport | null) {
  if (process.env.NODE_ENV === "production" || process.env.VERCEL === "1") {
    return;
  }
  const holder = globalThis as typeof globalThis & {
    __kvTestNotificationTransport?: NotificationTestTransport | null;
  };
  holder.__kvTestNotificationTransport = transport;
}

function isRealEnvValue(value: string | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  return (
    !lower.startsWith("placeholder") &&
    !lower.startsWith("generate-") &&
    !lower.includes("your-") &&
    trimmed !== "rzp_test_placeholder"
  );
}

export function getAppBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, "");
  }
  return "https://kashmir-vivah.vercel.app";
}

export function getSuperAdminEmail(): string {
  const configured =
    process.env.ADMIN_EMAIL?.trim() || process.env.ADMIN_ALERT_EMAIL?.trim();
  if (configured && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(configured)) {
    return configured.toLowerCase();
  }
  return DEFAULT_SUPER_ADMIN_EMAIL;
}

export function getAdminMobileNumbers(): string[] {
  const raw = process.env.ADMIN_ALERT_PHONES?.trim();
  if (!raw) return [...DEFAULT_ADMIN_PHONES];
  const parsed = raw
    .split(",")
    .map((p) => p.replace(/[^\d+]/g, "").trim())
    .filter((p) => p.length >= 10);
  return parsed.length > 0 ? Array.from(new Set(parsed)) : [...DEFAULT_ADMIN_PHONES];
}

export function normalizeIndianPhoneE164(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return `+${digits}`;
  return raw.startsWith("+") ? raw : `+${digits}`;
}

export function normalizePhone10Digits(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeDispatchError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || "Unknown error");
  return raw
    .replace(/(Bearer|Basic)\s+[A-Za-z0-9._~+/-]+=*/gi, "$1 [REDACTED]")
    .replace(/re_[A-Za-z0-9_]{12,}/g, "[REDACTED_KEY]")
    .slice(0, 400);
}

export function getEmailProviderConfig(): EmailProviderConfig {
  const resendKey = process.env.RESEND_API_KEY;
  const gmailUser = process.env.GMAIL_USER;
  const gmailPass = process.env.GMAIL_APP_PASSWORD;
  const smtpHost = process.env.SMTP_HOST;
  const smtpPortRaw = process.env.SMTP_PORT;
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const emailFrom = process.env.EMAIL_FROM;

  const preferredProvider = process.env.EMAIL_PROVIDER?.trim().toUpperCase();

  if (
    isRealEnvValue(resendKey) &&
    (!preferredProvider || preferredProvider === "RESEND")
  ) {
    const fromAddress = isRealEnvValue(emailFrom)
      ? emailFrom
      : `${BRAND_NAME} <onboarding@resend.dev>`;
    return {
      configured: true,
      provider: "RESEND",
      fromAddress,
      missingVars: [],
      resendApiKey: resendKey,
    };
  }

  if (isRealEnvValue(gmailUser) && isRealEnvValue(gmailPass)) {
    const normalizedAppPass = gmailPass.replace(/\s+/g, "");
    return {
      configured: true,
      provider: "SMTP",
      fromAddress: isRealEnvValue(emailFrom)
        ? emailFrom
        : `${BRAND_NAME} <${gmailUser.trim()}>`,
      missingVars: [],
      smtp: {
        host: "smtp.gmail.com",
        port: 465,
        secure: true,
        user: gmailUser.trim(),
        pass: normalizedAppPass,
      },
    };
  }

  if (
    isRealEnvValue(smtpHost) &&
    isRealEnvValue(smtpUser) &&
    isRealEnvValue(smtpPass)
  ) {
    const port = Number(smtpPortRaw) || 587;
    return {
      configured: true,
      provider: "SMTP",
      fromAddress: isRealEnvValue(emailFrom)
        ? emailFrom
        : `${BRAND_NAME} <${smtpUser}>`,
      missingVars: [],
      smtp: {
        host: smtpHost,
        port,
        secure: port === 465,
        user: smtpUser,
        pass: smtpPass,
      },
    };
  }

  const specificMissing: string[] = [];
  if (isRealEnvValue(gmailUser) && !isRealEnvValue(gmailPass)) {
    specificMissing.push("GMAIL_APP_PASSWORD");
  } else if (!isRealEnvValue(gmailUser) && isRealEnvValue(gmailPass)) {
    specificMissing.push("GMAIL_USER");
  } else {
    specificMissing.push(
      "GMAIL_USER & GMAIL_APP_PASSWORD (or SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM)",
      "or RESEND_API_KEY & EMAIL_FROM"
    );
  }

  return {
    configured: false,
    provider: "NONE",
    fromAddress: `${BRAND_NAME} <notifications@kashmirvivah.local>`,
    missingVars: specificMissing,
  };
}

export function getMobileProviderConfig(): MobileProviderConfig {
  const twilioSid = process.env.TWILIO_ACCOUNT_SID;
  const twilioToken = process.env.TWILIO_AUTH_TOKEN;
  const twilioWhatsAppFrom = process.env.TWILIO_WHATSAPP_FROM;
  const twilioSmsFrom = process.env.TWILIO_PHONE_NUMBER;
  const waPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const waAccessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const fast2SmsKey = process.env.FAST2SMS_API_KEY;
  const msg91Key = process.env.MSG91_AUTH_KEY;
  const msg91TemplateId = process.env.MSG91_TEMPLATE_ID;

  if (
    isRealEnvValue(twilioSid) &&
    isRealEnvValue(twilioToken) &&
    isRealEnvValue(twilioWhatsAppFrom)
  ) {
    return {
      configured: true,
      provider: "TWILIO_WHATSAPP",
      channel: "WHATSAPP",
      missingVars: [],
      creds: {
        accountSid: twilioSid,
        authToken: twilioToken,
        from: twilioWhatsAppFrom,
      },
    };
  }

  if (isRealEnvValue(waPhoneId) && isRealEnvValue(waAccessToken)) {
    return {
      configured: true,
      provider: "WHATSAPP_CLOUD",
      channel: "WHATSAPP",
      missingVars: [],
      creds: {
        phoneNumberId: waPhoneId,
        accessToken: waAccessToken,
      },
    };
  }

  if (
    isRealEnvValue(twilioSid) &&
    isRealEnvValue(twilioToken) &&
    isRealEnvValue(twilioSmsFrom)
  ) {
    return {
      configured: true,
      provider: "TWILIO_SMS",
      channel: "SMS",
      missingVars: [],
      creds: {
        accountSid: twilioSid,
        authToken: twilioToken,
        from: twilioSmsFrom,
      },
    };
  }

  if (isRealEnvValue(fast2SmsKey)) {
    return {
      configured: true,
      provider: "FAST2SMS",
      channel: "SMS",
      missingVars: [],
      creds: { apiKey: fast2SmsKey },
    };
  }

  if (isRealEnvValue(msg91Key) && isRealEnvValue(msg91TemplateId)) {
    return {
      configured: true,
      provider: "MSG91",
      channel: "SMS",
      missingVars: [],
      creds: { authKey: msg91Key, templateId: msg91TemplateId },
    };
  }

  return {
    configured: false,
    provider: "NONE",
    channel: "SMS",
    missingVars: [
      "TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN & TWILIO_PHONE_NUMBER (or TWILIO_WHATSAPP_FROM)",
      "or WHATSAPP_PHONE_NUMBER_ID & WHATSAPP_ACCESS_TOKEN",
      "or FAST2SMS_API_KEY / (MSG91_AUTH_KEY & MSG91_TEMPLATE_ID)",
    ],
  };
}

export function getNotificationProviderSummary() {
  const email = getEmailProviderConfig();
  const mobile = getMobileProviderConfig();
  return {
    email: {
      configured: email.configured,
      provider: email.provider,
      adminRecipient: getSuperAdminEmail(),
      missingVars: email.missingVars,
    },
    mobile: {
      configured: mobile.configured,
      provider: mobile.provider,
      channel: mobile.channel,
      adminRecipients: getAdminMobileNumbers(),
      missingVars: mobile.missingVars,
    },
  };
}

async function claimDispatchRecord({
  eventKey,
  channel,
  eventType,
  recipient,
  subject,
}: {
  eventKey: string;
  channel: "EMAIL" | "SMS" | "WHATSAPP";
  eventType: string;
  recipient: string;
  subject?: string;
}): Promise<{ claimed: true; id: string } | { claimed: false }> {
  try {
    const row = await prisma.notificationDispatch.create({
      data: {
        eventKey,
        channel,
        eventType,
        recipient,
        subject: subject?.slice(0, 200) || null,
        status: "PENDING",
      },
      select: { id: true },
    });
    return { claimed: true, id: row.id };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return { claimed: false };
    }
    throw error;
  }
}

async function finalizeDispatchRecord(
  id: string,
  data: {
    status: "SENT" | "SKIPPED_UNCONFIGURED" | "FAILED";
    provider: string;
    providerMsgId?: string | null;
    errorDetail?: string | null;
  }
) {
  try {
    await prisma.notificationDispatch.update({
      where: { id },
      data: {
        status: data.status,
        provider: data.provider,
        providerMsgId: data.providerMsgId || null,
        errorDetail: data.errorDetail ? data.errorDetail.slice(0, 450) : null,
      },
    });
  } catch (err) {
    console.error("Failed finalizing NotificationDispatch:", sanitizeDispatchError(err));
  }
}

export async function dispatchEmailNotification(
  payload: OutboundEmailPayload
): Promise<DispatchOutcome> {
  const claim = await claimDispatchRecord({
    eventKey: payload.eventKey,
    channel: "EMAIL",
    eventType: payload.eventType,
    recipient: payload.to,
    subject: payload.subject,
  });

  if (!claim.claimed) {
    return {
      channel: "EMAIL",
      recipient: payload.to,
      status: "DEDUPLICATED",
      provider: "NONE",
    };
  }

  const testTransport = getGlobalTestTransport();
  if (testTransport?.sendEmail) {
    try {
      const res = await testTransport.sendEmail(payload);
      await finalizeDispatchRecord(claim.id, {
        status: "SENT",
        provider: "TEST_TRANSPORT",
        providerMsgId: res?.id || null,
      });
      return {
        channel: "EMAIL",
        recipient: payload.to,
        status: "SENT",
        provider: "TEST_TRANSPORT",
        providerMsgId: res?.id || null,
      };
    } catch (err) {
      const errorDetail = sanitizeDispatchError(err);
      await finalizeDispatchRecord(claim.id, {
        status: "FAILED",
        provider: "TEST_TRANSPORT",
        errorDetail,
      });
      return {
        channel: "EMAIL",
        recipient: payload.to,
        status: "FAILED",
        provider: "TEST_TRANSPORT",
        errorDetail,
      };
    }
  }

  const config = getEmailProviderConfig();
  if (!config.configured) {
    const errorDetail = `Email provider not configured. Missing: ${config.missingVars.join("; ")}`;
    await finalizeDispatchRecord(claim.id, {
      status: "SKIPPED_UNCONFIGURED",
      provider: "NONE",
      errorDetail,
    });
    return {
      channel: "EMAIL",
      recipient: payload.to,
      status: "SKIPPED_UNCONFIGURED",
      provider: "NONE",
      errorDetail,
    };
  }

  try {
    if (config.provider === "RESEND" && config.resendApiKey) {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: config.fromAddress,
          to: [payload.to],
          subject: payload.subject,
          text: payload.text,
          html: payload.html,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        id?: string;
        message?: string;
      };
      if (!res.ok) {
        throw new Error(json.message || `Resend HTTP ${res.status}`);
      }
      await finalizeDispatchRecord(claim.id, {
        status: "SENT",
        provider: "RESEND",
        providerMsgId: json.id || null,
      });
      return {
        channel: "EMAIL",
        recipient: payload.to,
        status: "SENT",
        provider: "RESEND",
        providerMsgId: json.id || null,
      };
    }

    if (config.provider === "SMTP" && config.smtp) {
      const transporter = nodemailer.createTransport({
        host: config.smtp.host,
        port: config.smtp.port,
        secure: config.smtp.secure,
        auth: {
          user: config.smtp.user,
          pass: config.smtp.pass,
        },
      });
      const info = await transporter.sendMail({
        from: config.fromAddress,
        to: payload.to,
        subject: payload.subject,
        text: payload.text,
        html: payload.html,
      });
      await finalizeDispatchRecord(claim.id, {
        status: "SENT",
        provider: "SMTP",
        providerMsgId: info.messageId || null,
      });
      return {
        channel: "EMAIL",
        recipient: payload.to,
        status: "SENT",
        provider: "SMTP",
        providerMsgId: info.messageId || null,
      };
    }

    throw new Error("Unsupported email provider state.");
  } catch (err) {
    const errorDetail = sanitizeDispatchError(err);
    await finalizeDispatchRecord(claim.id, {
      status: "FAILED",
      provider: config.provider,
      errorDetail,
    });
    return {
      channel: "EMAIL",
      recipient: payload.to,
      status: "FAILED",
      provider: config.provider,
      errorDetail,
    };
  }
}

export async function dispatchAdminMobileNotifications(
  payload: OutboundMobilePayload
): Promise<DispatchOutcome[]> {
  const targets = payload.phones
    ? Array.from(new Set(payload.phones))
    : getAdminMobileNumbers();
  const config = getMobileProviderConfig();
  const testTransport = getGlobalTestTransport();

  return Promise.all(
    targets.map(async (phone): Promise<DispatchOutcome> => {
      const cleanPhone = normalizePhone10Digits(phone);
      const eventKey = `${payload.eventKeyPrefix}:${cleanPhone}`;
      const channel =
        config.provider === "TWILIO_WHATSAPP" || config.provider === "WHATSAPP_CLOUD"
          ? "WHATSAPP"
          : "SMS";

      const claim = await claimDispatchRecord({
        eventKey,
        channel,
        eventType: payload.eventType,
        recipient: normalizeIndianPhoneE164(phone),
      });

      if (!claim.claimed) {
        return {
          channel,
          recipient: phone,
          status: "DEDUPLICATED",
          provider: "NONE",
        };
      }

      if (testTransport?.sendMobile) {
        try {
          const res = await testTransport.sendMobile({
            phone: normalizeIndianPhoneE164(phone),
            message: payload.message,
            eventType: payload.eventType,
          });
          const testChannel = res?.channel || channel;
          const testProvider = res?.provider || "TEST_TRANSPORT";
          await finalizeDispatchRecord(claim.id, {
            status: "SENT",
            provider: testProvider,
            providerMsgId: res?.id || null,
          });
          return {
            channel: testChannel,
            recipient: normalizeIndianPhoneE164(phone),
            status: "SENT",
            provider: testProvider,
            providerMsgId: res?.id || null,
          };
        } catch (err) {
          const errorDetail = sanitizeDispatchError(err);
          await finalizeDispatchRecord(claim.id, {
            status: "FAILED",
            provider: "TEST_TRANSPORT",
            errorDetail,
          });
          return {
            channel,
            recipient: normalizeIndianPhoneE164(phone),
            status: "FAILED",
            provider: "TEST_TRANSPORT",
            errorDetail,
          };
        }
      }

      if (!config.configured || !config.creds) {
        const errorDetail = `Mobile SMS/WhatsApp provider not configured. Missing: ${config.missingVars.join("; ")}`;
        await finalizeDispatchRecord(claim.id, {
          status: "SKIPPED_UNCONFIGURED",
          provider: "NONE",
          errorDetail,
        });
        return {
          channel,
          recipient: normalizeIndianPhoneE164(phone),
          status: "SKIPPED_UNCONFIGURED",
          provider: "NONE",
          errorDetail,
        };
      }

      try {
        const toE164 = normalizeIndianPhoneE164(phone);
        let providerMsgId: string | null = null;

        if (
          config.provider === "TWILIO_WHATSAPP" ||
          config.provider === "TWILIO_SMS"
        ) {
          const sid = config.creds.accountSid;
          const token = config.creds.authToken;
          const fromVal =
            config.provider === "TWILIO_WHATSAPP"
              ? config.creds.from.startsWith("whatsapp:")
                ? config.creds.from
                : `whatsapp:${config.creds.from}`
              : config.creds.from;
          const toVal =
            config.provider === "TWILIO_WHATSAPP" ? `whatsapp:${toE164}` : toE164;

          const body = new URLSearchParams({
            To: toVal,
            From: fromVal,
            Body: payload.message,
          });
          const res = await fetch(
            `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`,
            {
              method: "POST",
              headers: {
                Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`,
                "Content-Type": "application/x-www-form-urlencoded",
              },
              body: body.toString(),
            }
          );
          const json = (await res.json().catch(() => ({}))) as {
            sid?: string;
            message?: string;
          };
          if (!res.ok) throw new Error(json.message || `Twilio HTTP ${res.status}`);
          providerMsgId = json.sid || null;
        } else if (config.provider === "WHATSAPP_CLOUD") {
          const res = await fetch(
            `https://graph.facebook.com/v21.0/${encodeURIComponent(config.creds.phoneNumberId)}/messages`,
            {
              method: "POST",
              headers: {
                Authorization: `Bearer ${config.creds.accessToken}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                messaging_product: "whatsapp",
                to: toE164.replace("+", ""),
                type: "text",
                text: { preview_url: false, body: payload.message },
              }),
            }
          );
          const json = (await res.json().catch(() => ({}))) as {
            messages?: Array<{ id?: string }>;
            error?: { message?: string };
          };
          if (!res.ok) {
            throw new Error(json.error?.message || `WhatsApp Cloud HTTP ${res.status}`);
          }
          providerMsgId = json.messages?.[0]?.id || null;
        } else if (config.provider === "FAST2SMS") {
          const res = await fetch("https://www.fast2sms.com/dev/bulkV2", {
            method: "POST",
            headers: {
              authorization: config.creds.apiKey,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              route: "q",
              message: payload.message.slice(0, 160),
              language: "english",
              numbers: cleanPhone,
            }),
          });
          const json = (await res.json().catch(() => ({}))) as {
            request_id?: string;
            message?: string | string[];
            return?: boolean;
          };
          if (!res.ok || json.return === false) {
            const msg = Array.isArray(json.message)
              ? json.message.join(", ")
              : json.message;
            throw new Error(msg || `Fast2SMS HTTP ${res.status}`);
          }
          providerMsgId = json.request_id || null;
        } else if (config.provider === "MSG91") {
          const res = await fetch("https://control.msg91.com/api/v5/flow/", {
            method: "POST",
            headers: {
              authkey: config.creds.authKey,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              template_id: config.creds.templateId,
              recipients: [
                {
                  mobiles: toE164.replace("+", ""),
                  message: payload.message.slice(0, 160),
                },
              ],
            }),
          });
          const json = (await res.json().catch(() => ({}))) as {
            request_id?: string;
            message?: string;
          };
          if (!res.ok) throw new Error(json.message || `MSG91 HTTP ${res.status}`);
          providerMsgId = json.request_id || null;
        }

        await finalizeDispatchRecord(claim.id, {
          status: "SENT",
          provider: config.provider,
          providerMsgId,
        });
        return {
          channel,
          recipient: toE164,
          status: "SENT",
          provider: config.provider,
          providerMsgId,
        };
      } catch (err) {
        const errorDetail = sanitizeDispatchError(err);
        await finalizeDispatchRecord(claim.id, {
          status: "FAILED",
          provider: config.provider,
          errorDetail,
        });
        return {
          channel,
          recipient: normalizeIndianPhoneE164(phone),
          status: "FAILED",
          provider: config.provider,
          errorDetail,
        };
      }
    })
  );
}

const pendingBackgroundTasks = new Set<Promise<unknown>>();

export async function flushNotificationDispatches(): Promise<void> {
  if (pendingBackgroundTasks.size === 0) return;
  await Promise.allSettled(Array.from(pendingBackgroundTasks));
}

export function scheduleBackgroundNotification(task: () => Promise<unknown>): void {
  const runner = async () => {
    try {
      await task();
    } catch (err) {
      console.error("Background notification failed:", sanitizeDispatchError(err));
    }
  };
  try {
    after(runner);
  } catch {
    // Fallback when invoked outside a Next.js HTTP lifecycle (e.g. unit tests)
    const p = runner().finally(() => {
      pendingBackgroundTasks.delete(p);
    });
    pendingBackgroundTasks.add(p);
  }
}

export async function notifyNewUserRegistration(input: {
  userId: string;
  fullName: string;
  email: string;
  mobile: string;
  gender: string;
  createdAt: Date;
  approvalStatus: string;
}) {
  const appOrigin = getAppBaseUrl();
  const adminEmail = getSuperAdminEmail();
  const reviewUrl = `${appOrigin}/admin?tab=approvals`;
  const formattedDate = input.createdAt.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });

  const safeName = escapeHtml(input.fullName);
  const safeEmail = escapeHtml(input.email);
  const safeMobile = escapeHtml(input.mobile);
  const safeGender = escapeHtml(input.gender);
  const safeStatus = escapeHtml(input.approvalStatus);
  const safeUrl = escapeHtml(reviewUrl);

  const subject = `New User Registration – ${BRAND_NAME}`;
  const text = [
    `New user registration awaiting review on ${BRAND_NAME}:`,
    `Full Name: ${input.fullName}`,
    `Email: ${input.email}`,
    `Mobile: ${input.mobile}`,
    `Gender: ${input.gender}`,
    `Registered At: ${formattedDate} IST`,
    `Approval Status: ${input.approvalStatus}`,
    ``,
    `Open Admin Panel to review: ${reviewUrl}`,
  ].join("\n");

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#102a20;border:1px solid #d6d3d1;border-radius:12px;overflow:hidden;">
      <div style="background:#0A2A1E;color:#FEF3C7;padding:18px 24px;">
        <h2 style="margin:0;font-size:18px;">New User Registration – ${escapeHtml(BRAND_NAME)}</h2>
      </div>
      <div style="padding:20px 24px;background:#ffffff;font-size:14px;line-height:1.6;">
        <p>A new member has registered and is awaiting administrative verification:</p>
        <table style="width:100%;border-collapse:collapse;margin:12px 0;">
          <tr><td style="padding:6px 0;color:#57534e;width:150px;"><strong>Full Name:</strong></td><td>${safeName}</td></tr>
          <tr><td style="padding:6px 0;color:#57534e;"><strong>Email Address:</strong></td><td>${safeEmail}</td></tr>
          <tr><td style="padding:6px 0;color:#57534e;"><strong>Mobile Number:</strong></td><td>${safeMobile}</td></tr>
          <tr><td style="padding:6px 0;color:#57534e;"><strong>Gender:</strong></td><td>${safeGender}</td></tr>
          <tr><td style="padding:6px 0;color:#57534e;"><strong>Registered At:</strong></td><td>${escapeHtml(formattedDate)} IST</td></tr>
          <tr><td style="padding:6px 0;color:#57534e;"><strong>Approval Status:</strong></td><td><strong>${safeStatus}</strong></td></tr>
        </table>
        <p style="margin-top:18px;">
          <a href="${safeUrl}" style="display:inline-block;background:#0A2A1E;color:#FDE68A;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:bold;">
            Open Admin Panel to Review
          </a>
        </p>
      </div>
    </div>
  `;

  const smsText = `${BRAND_NAME}: New signup ${input.fullName} (${input.mobile}, ${input.email}) awaiting approval. Review: ${reviewUrl}`;

  const [emailResult, mobileResults] = await Promise.all([
    dispatchEmailNotification({
      eventKey: `email:reg:${input.userId}`,
      eventType: "NEW_REGISTRATION",
      to: adminEmail,
      subject,
      text,
      html,
    }),
    dispatchAdminMobileNotifications({
      eventKeyPrefix: `mobile:reg:${input.userId}`,
      eventType: "NEW_REGISTRATION",
      message: smsText,
    }),
  ]);

  return { emailResult, mobileResults };
}

export async function notifyAdminInquiryOrMessage(input: {
  sourceType: "INQUIRY" | "DIRECT_MESSAGE";
  eventId: string;
  senderName: string;
  senderContact?: string | null;
  subject: string;
  previewText: string;
  createdAt: Date;
  adminPath?: string;
}) {
  const appOrigin = getAppBaseUrl();
  const adminEmail = getSuperAdminEmail();
  const linkUrl = `${appOrigin}${input.adminPath || "/admin?tab=inquiries"}`;
  const cleanPreview = input.previewText.trim().slice(0, 240);
  const formattedDate = input.createdAt.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });

  const emailSubject = `${input.sourceType === "INQUIRY" ? "New Support Inquiry" : "Important Member Message"} – ${BRAND_NAME}: ${input.subject.slice(0, 80)}`;
  const text = [
    `Sender: ${input.senderName}${input.senderContact ? ` (${input.senderContact})` : ""}`,
    `Subject: ${input.subject}`,
    `Received At: ${formattedDate} IST`,
    `Message Preview: ${cleanPreview}`,
    ``,
    `View & respond in Admin Panel: ${linkUrl}`,
  ].join("\n");

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#102a20;border:1px solid #d6d3d1;border-radius:12px;overflow:hidden;">
      <div style="background:#0A2A1E;color:#FEF3C7;padding:18px 24px;">
        <h2 style="margin:0;font-size:18px;">${escapeHtml(input.sourceType === "INQUIRY" ? "New Admin Inquiry" : "Important Admin Message")} – ${escapeHtml(BRAND_NAME)}</h2>
      </div>
      <div style="padding:20px 24px;background:#ffffff;font-size:14px;line-height:1.6;">
        <p><strong>Sender:</strong> ${escapeHtml(input.senderName)}${input.senderContact ? ` (${escapeHtml(input.senderContact)})` : ""}</p>
        <p><strong>Subject:</strong> ${escapeHtml(input.subject)}</p>
        <p><strong>Date &amp; Time:</strong> ${escapeHtml(formattedDate)} IST</p>
        <div style="background:#FAF7F0;border:1px solid #e7e5e4;padding:12px 14px;border-radius:8px;margin:12px 0;">
          ${escapeHtml(cleanPreview)}
        </div>
        <p style="margin-top:16px;">
          <a href="${escapeHtml(linkUrl)}" style="display:inline-block;background:#0A2A1E;color:#FDE68A;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:bold;">
            View in Admin Panel
          </a>
        </p>
      </div>
    </div>
  `;

  const keyTag = input.sourceType === "INQUIRY" ? "inquiry" : "admin_msg";
  const eventType =
    input.sourceType === "INQUIRY" ? "NEW_INQUIRY" : "IMPORTANT_MESSAGE";
  const smsText = `${BRAND_NAME}: ${input.sourceType === "INQUIRY" ? "New inquiry" : "Admin message"} from ${input.senderName} - "${input.subject.slice(0, 60)}". View: ${linkUrl}`;

  const [emailResult, mobileResults] = await Promise.all([
    dispatchEmailNotification({
      eventKey: `email:${keyTag}:${input.eventId}`,
      eventType,
      to: adminEmail,
      subject: emailSubject,
      text,
      html,
    }),
    dispatchAdminMobileNotifications({
      eventKeyPrefix: `mobile:${keyTag}:${input.eventId}`,
      eventType,
      message: smsText,
    }),
  ]);

  return { emailResult, mobileResults };
}

export async function notifyAccountApprovalDecision(input: {
  decisionId: string;
  userId: string;
  userFullName: string;
  userEmail: string;
  approved: boolean;
  rejectionReason?: string | null;
  reviewedByName: string;
  reviewedAt: Date;
}) {
  const appOrigin = getAppBaseUrl();
  const adminEmail = getSuperAdminEmail();
  const loginUrl = `${appOrigin}/login`;
  const contactUrl = `${appOrigin}/contact`;
  const adminUrl = `${appOrigin}/admin`;
  const formattedDate = input.reviewedAt.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });

  const userSubject = input.approved
    ? `Account Approved – ${BRAND_NAME}`
    : `Registration Update – ${BRAND_NAME}`;

  const userText = input.approved
    ? [
        `Assalamu Alaikum ${input.userFullName},`,
        ``,
        `Your ${BRAND_NAME} account has been approved. You can now sign in.`,
        ``,
        `Sign In: ${loginUrl}`,
      ].join("\n")
    : [
        `Assalamu Alaikum ${input.userFullName},`,
        ``,
        `Thank you for applying to join ${BRAND_NAME}. At this time, your registration request could not be approved.`,
        input.rejectionReason ? `Reason: ${input.rejectionReason}` : "",
        ``,
        `If you believe this was an error or wish to clarify your details, please contact our team: ${contactUrl}`,
      ]
        .filter(Boolean)
        .join("\n");

  const userHtml = input.approved
    ? `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#102a20;border:1px solid #d6d3d1;border-radius:12px;overflow:hidden;">
        <div style="background:#0A2A1E;color:#FEF3C7;padding:18px 24px;">
          <h2 style="margin:0;font-size:18px;">Welcome to ${escapeHtml(BRAND_NAME)}</h2>
        </div>
        <div style="padding:20px 24px;background:#ffffff;font-size:14px;line-height:1.6;">
          <p>Assalamu Alaikum <strong>${escapeHtml(input.userFullName)}</strong>,</p>
          <p>Your ${escapeHtml(BRAND_NAME)} account has been approved. You can now sign in.</p>
          <p style="margin-top:18px;">
            <a href="${escapeHtml(loginUrl)}" style="display:inline-block;background:#0A2A1E;color:#FDE68A;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:bold;">
              Sign In to Your Account
            </a>
          </p>
        </div>
      </div>
    `
    : `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#102a20;border:1px solid #d6d3d1;border-radius:12px;overflow:hidden;">
        <div style="background:#0A2A1E;color:#FEF3C7;padding:18px 24px;">
          <h2 style="margin:0;font-size:18px;">Registration Status Update – ${escapeHtml(BRAND_NAME)}</h2>
        </div>
        <div style="padding:20px 24px;background:#ffffff;font-size:14px;line-height:1.6;">
          <p>Assalamu Alaikum <strong>${escapeHtml(input.userFullName)}</strong>,</p>
          <p>Thank you for submitting your registration to ${escapeHtml(BRAND_NAME)}. Unfortunately, our verification team could not approve your registration at this time.</p>
          ${
            input.rejectionReason
              ? `<p style="background:#fef2f2;border:1px solid #fecaca;padding:10px 14px;border-radius:8px;color:#991b1b;"><strong>Reason:</strong> ${escapeHtml(input.rejectionReason)}</p>`
              : ""
          }
          <p style="margin-top:18px;">
            <a href="${escapeHtml(contactUrl)}" style="display:inline-block;background:#0A2A1E;color:#FDE68A;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:bold;">
              Contact Support Team
            </a>
          </p>
        </div>
      </div>
    `;

  const actionLabel = input.approved ? "Approved" : "Rejected";
  const adminSubject = `Account ${actionLabel}: ${input.userFullName} – ${BRAND_NAME}`;
  const adminText = [
    `Administrator action completed on ${BRAND_NAME}:`,
    `Member: ${input.userFullName} (${input.userEmail})`,
    `Decision: ${actionLabel}`,
    input.rejectionReason ? `Reason: ${input.rejectionReason}` : "",
    `Reviewed By: ${input.reviewedByName}`,
    `Completed At: ${formattedDate} IST`,
    ``,
    `Open Admin Panel: ${adminUrl}`,
  ]
    .filter(Boolean)
    .join("\n");

  const adminHtml = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#102a20;border:1px solid #d6d3d1;border-radius:12px;overflow:hidden;">
      <div style="background:#0A2A1E;color:#FEF3C7;padding:18px 24px;">
        <h2 style="margin:0;font-size:18px;">Account ${escapeHtml(actionLabel)} Confirmation</h2>
      </div>
      <div style="padding:20px 24px;background:#ffffff;font-size:14px;line-height:1.6;">
        <p><strong>Member:</strong> ${escapeHtml(input.userFullName)} (${escapeHtml(input.userEmail)})</p>
        <p><strong>Decision:</strong> ${escapeHtml(actionLabel)}</p>
        ${input.rejectionReason ? `<p><strong>Reason:</strong> ${escapeHtml(input.rejectionReason)}</p>` : ""}
        <p><strong>Reviewed By:</strong> ${escapeHtml(input.reviewedByName)}</p>
        <p><strong>Completed At:</strong> ${escapeHtml(formattedDate)} IST</p>
        <p style="margin-top:16px;">
          <a href="${escapeHtml(adminUrl)}" style="display:inline-block;background:#0A2A1E;color:#FDE68A;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:bold;">
            Open Admin Panel
          </a>
        </p>
      </div>
    </div>
  `;

  const eventType = input.approved ? "ACCOUNT_APPROVED" : "ACCOUNT_REJECTED";
  const [userEmailResult, adminEmailResult] = await Promise.all([
    dispatchEmailNotification({
      eventKey: `email:decision_user:${input.decisionId}`,
      eventType,
      to: input.userEmail,
      subject: userSubject,
      text: userText,
      html: userHtml,
    }),
    dispatchEmailNotification({
      eventKey: `email:decision_admin:${input.decisionId}`,
      eventType,
      to: adminEmail,
      subject: adminSubject,
      text: adminText,
      html: adminHtml,
    }),
  ]);

  return { userEmailResult, adminEmailResult };
}

export async function notifyPaymentSubmission(input: {
  paymentId: string;
  submissionRevisionKey: string;
  userName: string;
  userEmail: string;
  packageName: string;
  amountInr: number;
  creditsRequested: number;
  paymentMethod: string;
  transactionReference: string;
}) {
  const appOrigin = getAppBaseUrl();
  const adminEmail = getSuperAdminEmail();
  const paymentsUrl = `${appOrigin}/admin?tab=payments`;
  const submittedAt = new Date().toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });

  const emailSubject = `New Payment Submitted for Verification – ${BRAND_NAME}`;
  const text = [
    `A member submitted a package payment awaiting verification on ${BRAND_NAME}:`,
    `Member: ${input.userName} (${input.userEmail})`,
    `Package: ${input.packageName} (${input.creditsRequested} profile credits)`,
    `Amount: ₹${input.amountInr}`,
    `Payment Method: ${input.paymentMethod}`,
    `UTR / Reference: ${input.transactionReference}`,
    `Status: Pending Verification`,
    `Submitted At: ${submittedAt} IST`,
    ``,
    `Verify payment in Admin Panel: ${paymentsUrl}`,
  ].join("\n");

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#102a20;border:1px solid #d6d3d1;border-radius:12px;overflow:hidden;">
      <div style="background:#0A2A1E;color:#FEF3C7;padding:18px 24px;">
        <h2 style="margin:0;font-size:18px;">New Payment Submitted – ${escapeHtml(BRAND_NAME)}</h2>
      </div>
      <div style="padding:20px 24px;background:#ffffff;font-size:14px;line-height:1.6;">
        <p>A package purchase payment requires administrative verification:</p>
        <table style="width:100%;border-collapse:collapse;margin:12px 0;">
          <tr><td style="padding:6px 0;color:#57534e;width:155px;"><strong>Member:</strong></td><td>${escapeHtml(input.userName)} (${escapeHtml(input.userEmail)})</td></tr>
          <tr><td style="padding:6px 0;color:#57534e;"><strong>Package:</strong></td><td>${escapeHtml(input.packageName)} (${input.creditsRequested} credits)</td></tr>
          <tr><td style="padding:6px 0;color:#57534e;"><strong>Amount:</strong></td><td><strong>₹${input.amountInr}</strong></td></tr>
          <tr><td style="padding:6px 0;color:#57534e;"><strong>Method:</strong></td><td>${escapeHtml(input.paymentMethod)}</td></tr>
          <tr><td style="padding:6px 0;color:#57534e;"><strong>UTR / Reference:</strong></td><td>${escapeHtml(input.transactionReference)}</td></tr>
          <tr><td style="padding:6px 0;color:#57534e;"><strong>Status:</strong></td><td><strong>Pending Verification</strong></td></tr>
          <tr><td style="padding:6px 0;color:#57534e;"><strong>Submitted At:</strong></td><td>${escapeHtml(submittedAt)} IST</td></tr>
        </table>
        <p style="margin-top:18px;">
          <a href="${escapeHtml(paymentsUrl)}" style="display:inline-block;background:#0A2A1E;color:#FDE68A;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:bold;">
            Review Payment in Admin Panel
          </a>
        </p>
      </div>
    </div>
  `;

  const smsText = `${BRAND_NAME}: Payment ₹${input.amountInr} (${input.packageName}, ${input.paymentMethod}) submitted by ${input.userName} [Ref: ${input.transactionReference}]. Verify: ${paymentsUrl}`;

  const [emailResult, mobileResults] = await Promise.all([
    dispatchEmailNotification({
      eventKey: `email:payment:${input.paymentId}:${input.submissionRevisionKey}`,
      eventType: "PAYMENT_SUBMITTED",
      to: adminEmail,
      subject: emailSubject,
      text,
      html,
    }),
    dispatchAdminMobileNotifications({
      eventKeyPrefix: `mobile:payment:${input.paymentId}:${input.submissionRevisionKey}`,
      eventType: "PAYMENT_SUBMITTED",
      message: smsText,
    }),
  ]);

  return { emailResult, mobileResults };
}
