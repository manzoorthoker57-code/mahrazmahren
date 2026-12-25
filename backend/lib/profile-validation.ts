import { z } from "zod";

const optionalTrimmedString = (max: number) =>
  z.preprocess(
    (val) => (val === null || val === undefined ? undefined : val),
    z.string().trim().max(max).optional()
  );

const optionalBoundedInt = (min: number, max: number) =>
  z.preprocess(
    (val) => (val === null || val === undefined || val === "" ? undefined : val),
    z.coerce.number().int().min(min).max(max).optional()
  );

function optionalEnum<T extends [string, ...string[]]>(values: T) {
  return z.preprocess(
    (val) => (val === null || val === undefined || val === "" ? undefined : val),
    z.enum(values).optional()
  );
}

const optionalBoolean = () =>
  z.preprocess(
    (val) => (val === null || val === undefined ? undefined : val),
    z.boolean().optional()
  );

export const partnerPrefSchema = z.object({
  minAge: optionalBoundedInt(18, 100),
  maxAge: optionalBoundedInt(18, 100),
  minHeight: optionalBoundedInt(100, 250),
  maxHeight: optionalBoundedInt(100, 250),
  maritalStatus: optionalTrimmedString(60),
  districts: optionalTrimmedString(500),
  education: optionalTrimmedString(200),
  profession: optionalTrimmedString(200),
  languages: optionalTrimmedString(200),
  relocationPreference: optionalTrimmedString(120),
  notes: optionalTrimmedString(1000),
});

export const profileUpdateSchema = z.object({
  profileCreatedBy: optionalEnum(["SELF", "PARENT", "SIBLING", "GUARDIAN", "RELATIVE"]),
  headline: optionalTrimmedString(200),
  bio: optionalTrimmedString(3000),
  maritalStatus: optionalEnum(["NEVER_MARRIED", "DIVORCED", "WIDOWED", "AWAITING_DIVORCE"]),
  height: optionalBoundedInt(100, 250),
  physicalStatus: optionalEnum(["NORMAL", "PHYSICALLY_CHALLENGED"]),
  state: optionalTrimmedString(100),
  district: optionalTrimmedString(100),
  city: optionalTrimmedString(100),
  nativePlace: optionalTrimmedString(150),
  community: optionalTrimmedString(100),
  motherTongue: optionalTrimmedString(100),
  languagesKnown: optionalTrimmedString(300),
  willingnessToRelocate: optionalTrimmedString(100),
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
  familyValues: optionalTrimmedString(100),
  fathersOccupation: optionalTrimmedString(200),
  mothersOccupation: optionalTrimmedString(200),
  siblingsDetails: optionalTrimmedString(500),
  familyLocation: optionalTrimmedString(200),
  familyContactPreference: optionalTrimmedString(100),
  diet: optionalTrimmedString(100),
  smoking: optionalTrimmedString(50),
  drinking: optionalTrimmedString(50),
  hobbies: optionalTrimmedString(500),
  religiousPractice: optionalTrimmedString(100),
  marriageIntentions: optionalTrimmedString(1000),
  photoVisibility: optionalEnum(["ALL_MEMBERS", "CONNECTED_ONLY", "BLURRED"]),
  contactVisibility: optionalEnum(["ACCEPTED_ONLY", "PREMIUM_ONLY", "REQUEST_ONLY"]),
  partnerPreference: z.preprocess(
    (val) => (val === null ? undefined : val),
    partnerPrefSchema.optional()
  ),
});
