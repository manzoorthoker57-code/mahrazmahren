import { prisma, SAFE_PHOTO_SELECT } from "@backend/lib/prisma";
import { jsonSuccess, parseSafeJsonObject, withApiAuth } from "@backend/lib/api-auth";
import { profileUpdateSchema } from "@backend/lib/profile-validation";
import {
  ANY_DISTRICT_OPTION,
  ANY_EDUCATION_OPTION,
  ANY_VILLAGE_OPTION,
  isValidVillageForDistrict,
} from "@frontend/lib/jk-locations";

export const GET = withApiAuth(async (_req, _ctx, { session }) => {
  const profile = await prisma.matrimonialProfile.findUnique({
    where: { userId: session.userId },
    include: {
      user: {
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
      },
      photos: {
        select: SAFE_PHOTO_SELECT,
        orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
      },
      partnerPreference: true,
    },
  });

  return jsonSuccess({ profile });
});

export const PUT = withApiAuth(async (req, _ctx, { session }) => {
  const parsedBody = await parseSafeJsonObject(req, 32768);
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  const body = profileUpdateSchema.parse(parsedBody.data);

  const existingProfile = await prisma.matrimonialProfile.findUnique({
    where: { userId: session.userId },
    select: {
      id: true,
      headline: true,
      maritalStatus: true,
      height: true,
      highestEducation: true,
      profession: true,
      familyType: true,
      fathersOccupation: true,
      mothersOccupation: true,
      bio: true,
      partnerPreference: {
        select: {
          districts: true,
          preferredVillage: true,
        },
      },
    },
  });

  const mergedForCompletion = {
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

  const updatedProfile = await prisma.matrimonialProfile.upsert({
    where: { userId: session.userId },
    create: {
      userId: session.userId,
      profileCreatedBy: body.profileCreatedBy || "SELF",
      headline: body.headline || "Seeking a compatible Kashmiri life partner",
      bio: body.bio || "",
      maritalStatus: body.maritalStatus || "NEVER_MARRIED",
      height: body.height || 165,
      physicalStatus: body.physicalStatus || "NORMAL",
      state: "Jammu & Kashmir",
      district: "Srinagar",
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
    },
    update: {
      profileCreatedBy: body.profileCreatedBy,
      headline: body.headline,
      bio: body.bio,
      maritalStatus: body.maritalStatus,
      height: body.height,
      physicalStatus: body.physicalStatus,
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
      fathersOccupation: body.fathersOccupation,
      mothersOccupation: body.mothersOccupation,
      siblingsDetails: body.siblingsDetails,
      familyLocation: body.familyLocation,
      familyContactPreference: body.familyContactPreference,
      photoVisibility: body.photoVisibility,
      contactVisibility: body.contactVisibility,
      completionPercentage,
    },
  });

  if (body.partnerPreference) {
    const pref = body.partnerPreference;
    const effectiveDistrict =
      pref.districts ?? existingProfile?.partnerPreference?.districts ?? ANY_DISTRICT_OPTION;
    const resolvedVillage =
      pref.preferredVillage !== undefined
        ? pref.preferredVillage
        : isValidVillageForDistrict(
              effectiveDistrict,
              existingProfile?.partnerPreference?.preferredVillage
            )
          ? existingProfile?.partnerPreference?.preferredVillage || ANY_VILLAGE_OPTION
          : ANY_VILLAGE_OPTION;

    await prisma.partnerPreference.upsert({
      where: { profileId: updatedProfile.id },
      create: {
        profileId: updatedProfile.id,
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
      },
      update: {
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
      },
    });
  }

  return jsonSuccess({
    success: true,
    message: "Profile settings saved securely.",
    profile: updatedProfile,
  });
});
