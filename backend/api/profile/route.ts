import { prisma } from "@backend/lib/prisma";
import { jsonSuccess, parseSafeJsonObject, withApiAuth } from "@backend/lib/api-auth";
import { profileUpdateSchema } from "@backend/lib/profile-validation";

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
      photos: true,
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
      headline: true,
      maritalStatus: true,
      height: true,
      district: true,
      community: true,
      highestEducation: true,
      profession: true,
      familyType: true,
      familyValues: true,
      diet: true,
      bio: true,
    },
  });

  const mergedForCompletion = {
    headline: body.headline ?? existingProfile?.headline,
    maritalStatus: body.maritalStatus ?? existingProfile?.maritalStatus,
    height: body.height ?? existingProfile?.height,
    district: body.district ?? existingProfile?.district,
    community: body.community ?? existingProfile?.community,
    highestEducation: body.highestEducation ?? existingProfile?.highestEducation,
    profession: body.profession ?? existingProfile?.profession,
    familyType: body.familyType ?? existingProfile?.familyType,
    familyValues: body.familyValues ?? existingProfile?.familyValues,
    diet: body.diet ?? existingProfile?.diet,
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
      state: body.state || "Jammu & Kashmir",
      district: body.district || "Srinagar",
      city: body.city || "",
      nativePlace: body.nativePlace || "",
      community: body.community || "Sunni",
      motherTongue: body.motherTongue || "Kashmiri",
      languagesKnown: body.languagesKnown || "Kashmiri, Urdu",
      willingnessToRelocate: body.willingnessToRelocate || "WITHIN_KASHMIR",
      highestEducation: body.highestEducation || "Bachelors",
      educationDetails: body.educationDetails || "",
      institution: body.institution || "",
      profession: body.profession || "Professional",
      employmentType: body.employmentType || "PRIVATE_SECTOR",
      employer: body.employer || "",
      annualIncome: body.annualIncome || "Undisclosed",
      incomePrivate: body.incomePrivate ?? true,
      workLocation: body.workLocation || "",
      familyType: body.familyType || "NUCLEAR",
      familyValues: body.familyValues || "MODERATE",
      fathersOccupation: body.fathersOccupation || "",
      mothersOccupation: body.mothersOccupation || "",
      siblingsDetails: body.siblingsDetails || "",
      familyLocation: body.familyLocation || "",
      familyContactPreference: body.familyContactPreference || "PARENTS",
      diet: body.diet || "HALAL",
      smoking: body.smoking || "NO",
      drinking: body.drinking || "NO",
      hobbies: body.hobbies || "",
      religiousPractice: body.religiousPractice || "PRACTICING",
      marriageIntentions: body.marriageIntentions || "",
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
      state: body.state,
      district: body.district,
      city: body.city,
      nativePlace: body.nativePlace,
      community: body.community,
      motherTongue: body.motherTongue,
      languagesKnown: body.languagesKnown,
      willingnessToRelocate: body.willingnessToRelocate,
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
      familyValues: body.familyValues,
      fathersOccupation: body.fathersOccupation,
      mothersOccupation: body.mothersOccupation,
      siblingsDetails: body.siblingsDetails,
      familyLocation: body.familyLocation,
      familyContactPreference: body.familyContactPreference,
      diet: body.diet,
      smoking: body.smoking,
      drinking: body.drinking,
      hobbies: body.hobbies,
      religiousPractice: body.religiousPractice,
      marriageIntentions: body.marriageIntentions,
      photoVisibility: body.photoVisibility,
      contactVisibility: body.contactVisibility,
      completionPercentage,
    },
  });

  if (body.partnerPreference) {
    const pref = body.partnerPreference;
    await prisma.partnerPreference.upsert({
      where: { profileId: updatedProfile.id },
      create: {
        profileId: updatedProfile.id,
        minAge: pref.minAge || 20,
        maxAge: pref.maxAge || 35,
        minHeight: pref.minHeight || 150,
        maxHeight: pref.maxHeight || 190,
        maritalStatus: pref.maritalStatus || "NEVER_MARRIED",
        districts: pref.districts || "Any",
        education: pref.education || "Any",
        profession: pref.profession || "Any",
        languages: pref.languages || "Kashmiri, Urdu",
        relocationPreference: pref.relocationPreference || "Any",
        notes: pref.notes || "",
      },
      update: {
        minAge: pref.minAge,
        maxAge: pref.maxAge,
        minHeight: pref.minHeight,
        maxHeight: pref.maxHeight,
        maritalStatus: pref.maritalStatus,
        districts: pref.districts,
        education: pref.education,
        profession: pref.profession,
        languages: pref.languages,
        relocationPreference: pref.relocationPreference,
        notes: pref.notes,
      },
    });
  }

  return jsonSuccess({
    success: true,
    message: "Profile settings saved securely.",
    profile: updatedProfile,
  });
});
