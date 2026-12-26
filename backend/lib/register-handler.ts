import crypto from "crypto";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@backend/lib/prisma";
import { calculateAge } from "@backend/lib/auth";
import { BRAND_NAME } from "@frontend/lib/brand";
import { rateLimit } from "@backend/lib/rate-limit";
import {
  NO_STORE_HEADERS,
  extractClientIp,
  isSameOriginRequest,
  jsonError,
  parseSafeJsonObject,
} from "@backend/lib/api-auth";
import {
  notifyNewUserRegistration,
  scheduleBackgroundNotification,
} from "@backend/lib/outbound-notifications";

const MAX_BODY_BYTES = 8192;
const BCRYPT_ROUNDS = 10;
export const NAME_REGEX = /^[\p{L}\p{M}\s.'-]+$/u;

const optionalParentNameSchema = (label: string) =>
  z.preprocess(
    (val) => {
      if (val === null || val === undefined) return undefined;
      const trimmed = String(val).trim();
      return trimmed === "" ? undefined : trimmed;
    },
    z
      .string()
      .min(2, `${label} must be at least 2 characters`)
      .max(80, `${label} must not exceed 80 characters`)
      .regex(NAME_REGEX, `${label} contains unsupported characters`)
      .optional()
  );
const COUNTRY_REGEX = /^[\p{L}\p{M}\s.,()'&-]+$/u;
export const COUNTRY_CODE_REGEX = /^\+\d{1,4}$/;
export const PHONE_DIGITS_REGEX = /^\d{7,15}$/;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function parseStrictUtcDate(dateStr: string): Date | null {
  if (!ISO_DATE_REGEX.test(dateStr)) return null;

  const [yearStr, monthStr, dayStr] = dateStr.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return null;
  }

  return parsed;
}

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters")
      .max(80, "Full name must not exceed 80 characters")
      .regex(NAME_REGEX, "Full name contains unsupported characters"),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .max(254, "Email address is too long")
      .email("Invalid email address"),
    phone: z
      .string()
      .trim()
      .transform((val) => val.replace(/[\s-]/g, ""))
      .refine((val) => PHONE_DIGITS_REGEX.test(val), {
        message: "Phone number must contain 7 to 15 digits",
      }),
    countryCode: z
      .string()
      .trim()
      .default("+91")
      .refine((val) => COUNTRY_CODE_REGEX.test(val), {
        message: "Invalid country dialing code",
      }),
    password: z
      .string()
      .min(5, "Password must be at least 5 characters")
      .max(72, "Password must not exceed 72 characters")
      .refine((val) => Buffer.byteLength(val, "utf8") <= 72, {
        message: "Password must not exceed 72 UTF-8 bytes",
      }),
    dateOfBirth: z
      .string()
      .trim()
      .refine((val) => parseStrictUtcDate(val) !== null, {
        message: "Invalid date of birth (expected YYYY-MM-DD)",
      }),
    gender: z.enum(["MALE", "FEMALE"], {
      message: "Please select gender",
    }),
    currentCountry: z
      .string()
      .trim()
      .min(2, "Country is required")
      .max(80, "Country name is too long")
      .regex(COUNTRY_REGEX, "Country contains unsupported characters")
      .default("India"),
    profileCreatedBy: z
      .enum(["SELF", "PARENT", "SIBLING", "GUARDIAN", "RELATIVE"])
      .default("SELF"),
    fathersName: optionalParentNameSchema("Father's name"),
    mothersName: optionalParentNameSchema("Mother's name"),
    termsAccepted: z.literal(true, {
      message: "You must accept the Terms of Service and Privacy Policy",
    }),
  })
  .strict();

/**
 * Loop-free, hardened user registration handler shared across registration routes.
 */
export async function handleRegister(req: Request): Promise<NextResponse> {
  try {
    if (!isSameOriginRequest(req)) {
      return jsonError("Cross-origin registration request rejected.", 403);
    }

    const ip = extractClientIp(req);
    const ipLimiter = rateLimit(`register_ip_${ip}`, 8, 60 * 1000);
    if (!ipLimiter.success) {
      return jsonError(
        "Too many registration attempts. Please try again later.",
        429,
        { "Retry-After": "60" }
      );
    }

    const parsedBody = await parseSafeJsonObject(req, MAX_BODY_BYTES);
    if (!parsedBody.ok) {
      return parsedBody.response;
    }

    const validated = registerSchema.parse(parsedBody.data);

    // Secondary email-keyed rate limit mitigates rotated/spoofed IP headers.
    const emailHash = crypto.createHash("sha256").update(validated.email).digest("hex");
    const emailLimiter = rateLimit(`register_email_${emailHash}`, 5, 10 * 60 * 1000);
    if (!emailLimiter.success) {
      return jsonError(
        "Too many registration attempts for this email. Please wait before retrying.",
        429,
        { "Retry-After": "600" }
      );
    }

    const dob = parseStrictUtcDate(validated.dateOfBirth);
    if (!dob || dob.getTime() > Date.now()) {
      return jsonError("Please enter a valid past date of birth.", 400);
    }

    const age = calculateAge(dob);
    if (age < 18) {
      return jsonError(
        `You must be at least 18 years of age to register on ${BRAND_NAME}.`,
        400
      );
    }
    if (age > 100) {
      return jsonError("Please enter a valid date of birth.", 400);
    }

    // Always hash before checking existence so timing does not leak registered emails.
    const passwordHash = await bcrypt.hash(validated.password, BCRYPT_ROUNDS);
    const [registrationSetting, existing, primaryAdmin] = await Promise.all([
      prisma.platformSetting.findUnique({
        where: { key: "registration_open" },
        select: { value: true },
      }),
      prisma.user.findUnique({
        where: { email: validated.email },
        select: { id: true },
      }),
      prisma.user.findFirst({
        where: {
          role: { in: ["SUPER_ADMIN", "ADMIN"] },
          status: "ACTIVE",
        },
        orderBy: { createdAt: "asc" },
        select: { id: true },
      }),
    ]);

    if (registrationSetting?.value === "false") {
      return jsonError("New member registrations are currently paused.", 403);
    }

    if (existing) {
      return jsonError(
        "Unable to complete registration. Please verify your details or sign in if you already have an account.",
        400
      );
    }

    const userAgent = req.headers.get("user-agent")?.slice(0, 255) || null;
    const verificationToken = crypto.randomBytes(32).toString("hex");
    const verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const user = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          email: validated.email,
          passwordHash,
          fullName: validated.fullName,
          phone: validated.phone,
          countryCode: validated.countryCode,
          dateOfBirth: dob,
          gender: validated.gender,
          currentCountry: validated.currentCountry,
          role: "USER",
          status: "PENDING_APPROVAL",
          isEmailVerified: false,
          isPhoneVerified: false,
          termsAccepted: true,
          termsAcceptedAt: new Date(),
          profile: {
            create: {
              profileCreatedBy: validated.profileCreatedBy,
              headline: "Looking for a compatible partner",
              maritalStatus: "NEVER_MARRIED",
              height: validated.gender === "MALE" ? 175 : 162,
              state: "Jammu & Kashmir",
              district: "Srinagar",
              highestEducation: "Bachelors",
              profession: "Professional",
              fathersName: validated.fathersName || null,
              mothersName: validated.mothersName || null,
              profileStatus: "PENDING_REVIEW",
              completionPercentage: 30,
              partnerPreference: {
                create: {
                  minAge: Math.max(18, age - 4),
                  maxAge: age + 4,
                  maritalStatus: "NEVER_MARRIED",
                  districts: "Any",
                },
              },
            },
          },
          notificationPref: {
            create: {
              emailAlerts: true,
              interestAlerts: true,
              messageAlerts: true,
              matchAlerts: true,
            },
          },
          consents: {
            create: {
              consentType: "TERMS_OF_SERVICE",
              consented: true,
              ipAddress: ip,
              userAgent,
            },
          },
        },
        select: {
          id: true,
          email: true,
          fullName: true,
          phone: true,
          countryCode: true,
          gender: true,
          role: true,
          status: true,
          createdAt: true,
        },
      });

      await tx.verificationToken.create({
        data: {
          identifier: createdUser.email,
          token: verificationToken,
          expires: verificationExpires,
          type: "EMAIL_VERIFICATION",
        },
      });

      if (primaryAdmin) {
        await tx.notification.create({
          data: {
            userId: primaryAdmin.id,
            type: "SIGNUP_APPROVAL",
            title: "New Member Awaiting Approval",
            message: `${createdUser.fullName} (${createdUser.email}) submitted a registration for verification.`,
            link: "/admin",
          },
        });
      }

      return createdUser;
    });

    scheduleBackgroundNotification(() =>
      notifyNewUserRegistration({
        userId: user.id,
        fullName: user.fullName,
        email: user.email,
        mobile: `${user.countryCode} ${user.phone || ""}`.trim(),
        gender: user.gender,
        createdAt: user.createdAt,
        approvalStatus: user.status,
      })
    );

    return NextResponse.json(
      {
        success: true,
        pendingApproval: true,
        message: `Registration submitted! An administrator at ${BRAND_NAME} will verify and approve your account before you can sign in.`,
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          role: user.role,
          status: user.status,
        },
      },
      { status: 201, headers: NO_STORE_HEADERS }
    );
  } catch (error: unknown) {
    if (error instanceof z.ZodError) {
      return jsonError(error.issues[0]?.message || "Validation error", 400);
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "P2002"
    ) {
      return jsonError(
        "Unable to complete registration. Please verify your details or sign in if you already have an account.",
        400
      );
    }

    console.error("Register error:", error instanceof Error ? error.message : "Unknown error");
    return jsonError("An unexpected error occurred during registration. Please try again.", 500);
  }
}
