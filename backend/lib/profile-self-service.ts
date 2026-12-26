import { prisma } from "@backend/lib/prisma";
import { parseStrictUtcDate } from "@backend/lib/register-handler";
import { revalidateProfilePhotoPaths } from "@backend/lib/photo-security";
import type { ProfileUpdateInput } from "@backend/lib/profile-validation";
import {
  ANY_DISTRICT_OPTION,
  ANY_EDUCATION_OPTION,
  ANY_VILLAGE_OPTION,
  isValidVillageForDistrict,
  normalizeEditableProfileDistrict,
} from "@frontend/lib/jk-locations";

export class SelfProfileEditError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

/**
 * Safely updates only the authenticated user's own User identity fields and
 * MatrimonialProfile / PartnerPreference records without interactive BEGIN/COMMIT round-trip overhead.
 */
export async function updateOwnEditableProfile(
  userId: string,
  body: ProfileUpdateInput
) {
  const canonicalDistrict =
    body.district !== undefined
      ? normalizeEditableProfileDistrict(body.district) ?? undefined
      : undefined;
  const parsedDateOfBirth =
    body.dateOfBirth !== undefined
      ? parseStrictUtcDate(body.dateOfBirth) ?? undefined
      : undefined;

  const duplicateChecks: Array<{ email?: string; phone?: string }> = [];
  if (body.email !== undefined) duplicateChecks.push({ email: body.email });
  if (body.phone !== undefined) duplicateChecks.push({ phone: body.phone });

  const [existingUser, existingProfile, existingPref, duplicateMatches] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        dateOfBirth: true,
        gender: true,
        phone: true,
        countryCode: true,
        currentCountry: true,
      },
    }),
    prisma.matrimonialProfile.findUnique({
      where: { userId },
      select: {
        id: true,
        district: true,
        headline: true,
        maritalStatus: true,
        height: true,
        highestEducation: true,
        profession: true,
        familyType: true,
        fathersName: true,
        mothersName: true,
        fathersOccupation: true,
        mothersOccupation: true,
        bio: true,
      },
    }),
    body.partnerPreference
      ? prisma.partnerPreference.findFirst({
          where: { profile: { userId } },
          select: { districts: true, preferredVillage: true },
        })
      : Promise.resolve(null),
    duplicateChecks.length > 0
      ? prisma.user.findMany({
          where: {
            id: { not: userId },
            OR: duplicateChecks,
          },
          select: { id: true, email: true, phone: true },
        })
      : Promise.resolve([]),
  ]);

  if (!existingUser) {
    throw new SelfProfileEditError("User account not found.", 404);
  }

  for (const dup of duplicateMatches) {
    if (body.email !== undefined && dup.email.toLowerCase() === body.email) {
      throw new SelfProfileEditError(
        "This email address is already registered with another account.",
        409
      );
    }
    if (body.phone !== undefined && dup.phone && dup.phone === body.phone) {
      throw new SelfProfileEditError(
        "This mobile number is already registered with another account.",
        409
      );
    }
  }

  const mergedForCompletion = {
    district: canonicalDistrict ?? existingProfile?.district,
    headline: body.headline ?? existingProfile?.headline,
    maritalStatus: body.maritalStatus ?? existingProfile?.maritalStatus,
    height: body.height ?? existingProfile?.height,
    highestEducation: body.highestEducation ?? existingProfile?.highestEducation,
    profession: body.profession ?? existingProfile?.profession,
    familyType: body.familyType ?? existingProfile?.familyType,
    fathersOccupation: body.fathersOccupation ?? existingProfile?.fathersOccupation,
    mothersOccupation: body.mothersOccupation ?? existingProfile?.mothersOccupation,
    bio: body.bio ?? existingProfile?.bio,
  };

  const completedFields = Object.values(mergedForCompletion).filter(
    (f) => f !== undefined && f !== null && String(f).trim().length > 0
  ).length;
  const completionPercentage = Math.min(
    100,
    Math.round((completedFields / Object.keys(mergedForCompletion).length) * 100)
  );

  const userUpdateData: {
    fullName?: string;
    email?: string;
    phone?: string;
    countryCode?: string;
    dateOfBirth?: Date;
    gender?: "MALE" | "FEMALE";
  } = {};

  if (body.fullName !== undefined) userUpdateData.fullName = body.fullName;
  if (body.email !== undefined) userUpdateData.email = body.email;
  if (body.phone !== undefined) userUpdateData.phone = body.phone;
  if (body.countryCode !== undefined) userUpdateData.countryCode = body.countryCode;
  if (parsedDateOfBirth !== undefined) userUpdateData.dateOfBirth = parsedDateOfBirth;
  if (body.gender !== undefined) userUpdateData.gender = body.gender;

  let partnerCreate: Record<string, unknown> | undefined;
  let partnerUpdate: Record<string, unknown> | undefined;
  if (body.partnerPreference) {
    const pref = body.partnerPreference;
    const effectiveDistrict =
      pref.districts ?? existingPref?.districts ?? ANY_DISTRICT_OPTION;
    const resolvedVillage =
      pref.preferredVillage !== undefined
        ? pref.preferredVillage
        : isValidVillageForDistrict(effectiveDistrict, existingPref?.preferredVillage)
          ? existingPref?.preferredVillage || ANY_VILLAGE_OPTION
          : ANY_VILLAGE_OPTION;

    partnerCreate = {
      minAge: pref.minAge || 20,
      maxAge: pref.maxAge || 35,
      minHeight: pref.minHeight || 150,
      maxHeight: pref.maxHeight || 190,
      maritalStatus: pref.maritalStatus || "NEVER_MARRIED",
      districts: pref.districts || ANY_DISTRICT_OPTION,
      preferredVillage: resolvedVillage || ANY_VILLAGE_OPTION,
      education: pref.education || ANY_EDUCATION_OPTION,
      profession: pref.profession || "Any",
      languages: pref.languages || "Kashmiri, Urdu",
      relocationPreference: pref.relocationPreference || "Any",
    };

    partnerUpdate = {
      minAge: pref.minAge,
      maxAge: pref.maxAge,
      minHeight: pref.minHeight,
      maxHeight: pref.maxHeight,
      maritalStatus: pref.maritalStatus,
      districts: pref.districts,
      preferredVillage: resolvedVillage,
      education: pref.education,
      profession: pref.profession,
      languages: pref.languages,
      relocationPreference: pref.relocationPreference,
    };
  }

  const profileUpsertArgs = {
    where: { userId },
    create: {
      userId,
      profileCreatedBy: body.profileCreatedBy || "SELF",
      headline: body.headline || "Seeking a compatible Kashmiri life partner",
      bio: body.bio || "",
      maritalStatus: body.maritalStatus || "NEVER_MARRIED",
      height: body.height || 165,
      physicalStatus: body.physicalStatus || "NORMAL",
      state: "Jammu & Kashmir",
      district: canonicalDistrict || "Srinagar",
      city: "",
      nativePlace: "",
      community: "Sunni",
      motherTongue: "Kashmiri",
      languagesKnown: "Kashmiri, Urdu",
      willingnessToRelocate: "WITHIN_KASHMIR",
      highestEducation: body.highestEducation || "Graduate",
      educationDetails: body.educationDetails || "",
      institution: body.institution || "",
      profession: body.profession || "Professional",
      employmentType: body.employmentType || "PRIVATE_SECTOR",
      employer: body.employer || "",
      annualIncome: body.annualIncome || "Undisclosed",
      incomePrivate: body.incomePrivate ?? true,
      workLocation: body.workLocation || "",
      familyType: body.familyType || "NUCLEAR",
      familyValues: "MODERATE",
      fathersName: body.fathersName || "",
      mothersName: body.mothersName || "",
      fathersOccupation: body.fathersOccupation || "",
      mothersOccupation: body.mothersOccupation || "",
      siblingsDetails: body.siblingsDetails || "",
      familyLocation: body.familyLocation || "",
      familyContactPreference: body.familyContactPreference || "PARENTS",
      diet: "HALAL",
      smoking: "NO",
      drinking: "NO",
      hobbies: "",
      religiousPractice: "PRACTICING",
      marriageIntentions: "",
      photoVisibility: body.photoVisibility || "ALL_MEMBERS",
      contactVisibility: body.contactVisibility || "ACCEPTED_ONLY",
      completionPercentage,
      ...(partnerCreate ? { partnerPreference: { create: partnerCreate as any } } : {}),
    },
    update: {
      profileCreatedBy: body.profileCreatedBy,
      headline: body.headline,
      bio: body.bio,
      maritalStatus: body.maritalStatus,
      height: body.height,
      physicalStatus: body.physicalStatus,
      ...(canonicalDistrict !== undefined ? { district: canonicalDistrict } : {}),
      highestEducation: body.highestEducation,
      educationDetails: body.educationDetails,
      institution: body.institution,
      profession: body.profession,
      employmentType: body.employmentType,
      employer: body.employer,
      annualIncome: body.annualIncome,
      incomePrivate: body.incomePrivate,
      workLocation: body.workLocation,
      familyType: body.familyType,
      fathersName: body.fathersName,
      mothersName: body.mothersName,
      fathersOccupation: body.fathersOccupation,
      mothersOccupation: body.mothersOccupation,
      siblingsDetails: body.siblingsDetails,
      familyLocation: body.familyLocation,
      familyContactPreference: body.familyContactPreference,
      photoVisibility: body.photoVisibility,
      contactVisibility: body.contactVisibility,
      completionPercentage,
      ...(partnerCreate && partnerUpdate
        ? {
            partnerPreference: {
              upsert: {
                create: partnerCreate as any,
                update: partnerUpdate as any,
              },
            },
          }
        : {}),
    },
    include: {
      partnerPreference: true,
    },
  };

  if (Object.keys(userUpdateData).length > 0) {
    const [updatedUser, updatedProfile] = await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: userUpdateData,
        select: {
          id: true,
          email: true,
          fullName: true,
          dateOfBirth: true,
          gender: true,
          phone: true,
          countryCode: true,
          currentCountry: true,
        },
      }),
      prisma.matrimonialProfile.upsert(profileUpsertArgs),
    ]);

    if (body.photoVisibility !== undefined) {
      revalidateProfilePhotoPaths(updatedProfile.id);
    }

    return {
      updatedUser,
      updatedProfile: {
        ...updatedProfile,
        user: updatedUser,
      },
    };
  }

  const updatedProfile = await prisma.matrimonialProfile.upsert(profileUpsertArgs);
  if (body.photoVisibility !== undefined) {
    revalidateProfilePhotoPaths(updatedProfile.id);
  }
  return {
    updatedUser: existingUser,
    updatedProfile: {
      ...updatedProfile,
      user: existingUser,
    },
  };
}
