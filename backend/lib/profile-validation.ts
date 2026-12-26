import { z } from "zod";
import {
  COUNTRY_CODE_REGEX,
  NAME_REGEX,
  PHONE_DIGITS_REGEX,
  parseStrictUtcDate,
} from "@backend/lib/register-handler";
import { calculateAge } from "@backend/lib/auth";
import {
  ANY_DISTRICT_OPTION,
  ANY_EDUCATION_OPTION,
  ANY_VILLAGE_OPTION,
  findCanonicalDistrict,
  isValidVillageForDistrict,
  normalizeDistrictPreference,
  normalizeEditableProfileDistrict,
  normalizeEducationPreference,
  normalizeVillagePreference,
  PREFERRED_EDUCATION_LEVELS,
} from "@frontend/lib/jk-locations";

const optionalTrimmedString = (max: number) =>
  z.preprocess(
    (val) => (val === null || val === undefined ? undefined : val),
    z.string().trim().max(max).optional()
  );

const optionalParentName = (label: string) =>
  z.preprocess(
    (val) => (val === null || val === undefined ? undefined : String(val).trim()),
    z
      .string()
      .refine(
        (val) => val === "" || (val.length >= 2 && NAME_REGEX.test(val)),
        `${label} must be at least 2 valid letters if provided.`
      )
      .refine((val) => val.length <= 100, `${label} must not exceed 100 characters.`)
      .optional()
  );

const optionalBoundedInt = (min: number, max: number) =>
  z.preprocess(
    (val) => (val === null || val === undefined || val === "" ? undefined : val),
    z.coerce.number().int().min(min).max(max).optional()
  );

function optionalEnum<const T extends readonly [string, ...string[]]>(values: T) {
  return z.preprocess(
    (val) => (val === null || val === undefined || val === "" ? undefined : val),
    z.enum(values as unknown as [T[number], ...T[number][]]).optional()
  );
}

const optionalBoolean = () =>
  z.preprocess(
    (val) => (val === null || val === undefined ? undefined : val),
    z.boolean().optional()
  );

const PREFERRED_DISTRICT_INPUT = optionalTrimmedString(200);
const PREFERRED_VILLAGE_INPUT = optionalTrimmedString(150);
const PREFERRED_EDUCATION_INPUT = optionalTrimmedString(200);

function isAcceptableDistrictPref(raw: string): boolean {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed || trimmed === "any" || trimmed === "any district") return true;
  return findCanonicalDistrict(raw) !== null;
}

function isAcceptableEducationPref(raw: string): boolean {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed || trimmed === "any" || trimmed === "any education") return true;
  return PREFERRED_EDUCATION_LEVELS.some((level) => level.toLowerCase() === trimmed) ||
    normalizeEducationPreference(raw) !== ANY_EDUCATION_OPTION;
}

export const partnerPrefSchema = z
  .object({
    minAge: optionalBoundedInt(18, 100),
    maxAge: optionalBoundedInt(18, 100),
    minHeight: optionalBoundedInt(100, 250),
    maxHeight: optionalBoundedInt(100, 250),
    maritalStatus: optionalTrimmedString(60),
    districts: PREFERRED_DISTRICT_INPUT,
    preferredVillage: PREFERRED_VILLAGE_INPUT,
    education: PREFERRED_EDUCATION_INPUT,
    profession: optionalTrimmedString(200),
    languages: optionalTrimmedString(200),
    relocationPreference: optionalTrimmedString(120),
  })
  .superRefine((data, ctx) => {
    if (
      data.minAge !== undefined &&
      data.maxAge !== undefined &&
      data.minAge > data.maxAge
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["maxAge"],
        message: "Maximum preferred age must be greater than or equal to minimum age.",
      });
    }

    if (data.districts !== undefined && data.districts !== "") {
      if (!isAcceptableDistrictPref(data.districts)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["districts"],
          message: "Please select a valid Jammu & Kashmir district or 'Any District'.",
        });
      }
    }

    if (
      data.preferredVillage !== undefined &&
      data.preferredVillage !== "" &&
      data.preferredVillage.toLowerCase() !== "any" &&
      data.preferredVillage.toLowerCase() !== ANY_VILLAGE_OPTION.toLowerCase()
    ) {
      const normalizedDistrict = normalizeDistrictPreference(data.districts);
      if (normalizedDistrict === ANY_DISTRICT_OPTION) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["preferredVillage"],
          message: "Select a specific preferred district before choosing a village.",
        });
      } else if (!isValidVillageForDistrict(normalizedDistrict, data.preferredVillage)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["preferredVillage"],
          message: `Selected village does not belong to ${normalizedDistrict}.`,
        });
      }
    }

    if (data.education !== undefined && data.education !== "") {
      if (!isAcceptableEducationPref(data.education)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["education"],
          message: "Please choose a valid preferred education level.",
        });
      }
    }
  })
  .transform((data) => {
    const normalizedDistrict =
      data.districts !== undefined
        ? normalizeDistrictPreference(data.districts)
        : undefined;
    const normalizedVillage =
      data.preferredVillage !== undefined
        ? normalizeVillagePreference(normalizedDistrict, data.preferredVillage)
        : undefined;
    const normalizedEducation =
      data.education !== undefined
        ? normalizeEducationPreference(data.education)
        : undefined;

    return {
      ...data,
      districts: normalizedDistrict,
      preferredVillage: normalizedVillage,
      education: normalizedEducation,
    };
  });

export const FORBIDDEN_SELF_EDIT_KEYS = [
  "id",
  "userId",
  "role",
  "status",
  "passwordHash",
  "isVerified",
  "isEmailVerified",
  "isPhoneVerified",
  "profileCreditsAvailable",
  "profileCreditsPurchased",
] as const;

export function findForbiddenSelfEditKey(payload: Record<string, unknown>): string | null {
  for (const key of FORBIDDEN_SELF_EDIT_KEYS) {
    if (Object.prototype.hasOwnProperty.call(payload, key) && payload[key] !== undefined) {
      return key;
    }
  }
  return null;
}

const optionalNonNull = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((val) => (val === null || val === undefined ? undefined : val), schema.optional());

export const profileUpdateSchema = z.object({
  fullName: optionalNonNull(
    z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters.")
      .max(100, "Full name must not exceed 100 characters.")
      .regex(NAME_REGEX, "Full name contains unsupported characters.")
  ),
  email: optionalNonNull(
    z
      .string()
      .trim()
      .toLowerCase()
      .max(254, "Email address is too long.")
      .email("Please enter a valid email address.")
  ),
  countryCode: optionalNonNull(
    z
      .string()
      .trim()
      .refine((val) => COUNTRY_CODE_REGEX.test(val), {
        message: "Invalid country dialing code (e.g. +91).",
      })
  ),
  phone: optionalNonNull(
    z
      .string()
      .trim()
      .transform((val) => val.replace(/[\s-]/g, ""))
      .refine((val) => PHONE_DIGITS_REGEX.test(val), {
        message: "Mobile number must contain 7 to 15 digits.",
      })
  ),
  dateOfBirth: optionalNonNull(
    z
      .string()
      .trim()
      .refine((val) => {
        const parsed = parseStrictUtcDate(val);
        if (!parsed) return false;
        const age = calculateAge(parsed);
        return age >= 18 && age <= 100;
      }, "You must be at least 18 years old with a valid YYYY-MM-DD date of birth.")
  ),
  gender: optionalEnum(["MALE", "FEMALE"]),
  district: optionalNonNull(
    z
      .string()
      .trim()
      .min(2, "District is required.")
      .max(100, "District name is too long.")
      .refine((val) => normalizeEditableProfileDistrict(val) !== null, {
        message: "Please select a valid Jammu & Kashmir district or supported region.",
      })
      .transform((val) => normalizeEditableProfileDistrict(val) || val)
  ),
  profileCreatedBy: optionalEnum(["SELF", "PARENT", "SIBLING", "GUARDIAN", "RELATIVE"]),
  headline: optionalTrimmedString(200),
  bio: optionalTrimmedString(3000),
  maritalStatus: optionalEnum(["NEVER_MARRIED", "DIVORCED", "WIDOWED", "AWAITING_DIVORCE"]),
  height: optionalBoundedInt(100, 250),
  physicalStatus: optionalEnum(["NORMAL", "PHYSICALLY_CHALLENGED"]),
  highestEducation: optionalTrimmedString(150),
  educationDetails: optionalTrimmedString(300),
  institution: optionalTrimmedString(200),
  profession: optionalTrimmedString(150),
  professionDetails: optionalTrimmedString(300),
  employmentType: optionalTrimmedString(100),
  employer: optionalTrimmedString(200),
  annualIncome: optionalTrimmedString(100),
  incomePrivate: optionalBoolean(),
  workLocation: optionalTrimmedString(150),
  familyType: optionalTrimmedString(100),
  fathersName: optionalParentName("Father's name"),
  mothersName: optionalParentName("Mother's name"),
  fathersOccupation: optionalTrimmedString(200),
  mothersOccupation: optionalTrimmedString(200),
  siblingsDetails: optionalTrimmedString(500),
  familyLocation: optionalTrimmedString(200),
  familyContactPreference: optionalTrimmedString(100),
  photoVisibility: optionalEnum([
    "ALL_MEMBERS",
    "CONNECTED_ONLY",
    "BLURRED",
    "EVERYONE",
  ]),
  contactVisibility: optionalEnum(["ACCEPTED_ONLY", "PREMIUM_ONLY", "REQUEST_ONLY"]),
  partnerPreference: z.preprocess(
    (val) => (val === null ? undefined : val),
    partnerPrefSchema.optional()
  ),
});

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
