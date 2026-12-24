import { calculateAge } from "./auth";

export interface CompatibilityBreakdown {
  totalScore: number;
  factors: {
    ageMatch: { score: number; max: number; label: string; passed: boolean };
    locationMatch: { score: number; max: number; label: string; passed: boolean };
    educationMatch: { score: number; max: number; label: string; passed: boolean };
    languageMatch: { score: number; max: number; label: string; passed: boolean };
    lifestyleMatch: { score: number; max: number; label: string; passed: boolean };
  };
  explanation: string;
}

export function calculateCompatibility(
  myProfile: any,
  candidateProfile: any,
  myPreferences?: any
): CompatibilityBreakdown {
  if (!myProfile || !candidateProfile) {
    return {
      totalScore: 70,
      factors: {
        ageMatch: { score: 15, max: 20, label: "Age Alignment", passed: true },
        locationMatch: { score: 15, max: 20, label: "Regional Match", passed: true },
        educationMatch: { score: 15, max: 20, label: "Education Level", passed: true },
        languageMatch: { score: 15, max: 20, label: "Cultural & Linguistic Fit", passed: true },
        lifestyleMatch: { score: 10, max: 20, label: "Family & Lifestyle", passed: true },
      },
      explanation: "Estimated general alignment based on common cultural preferences.",
    };
  }

  const prefs = myPreferences || myProfile.partnerPreference;
  const candidateAge = calculateAge(new Date(candidateProfile.user?.dateOfBirth || "1995-01-01"));

  // 1. Age (25 points)
  let ageScore = 15;
  let agePassed = true;
  if (prefs?.minAge && prefs?.maxAge) {
    if (candidateAge >= prefs.minAge && candidateAge <= prefs.maxAge) {
      ageScore = 25;
      agePassed = true;
    } else if (Math.abs(candidateAge - prefs.minAge) <= 2 || Math.abs(candidateAge - prefs.maxAge) <= 2) {
      ageScore = 18;
      agePassed = true;
    } else {
      ageScore = 8;
      agePassed = false;
    }
  }

  // 2. Location / District (20 points)
  let locScore = 12;
  let locPassed = false;
  const prefDistricts = prefs?.districts?.toLowerCase() || "";
  const candDistrict = candidateProfile.district?.toLowerCase() || "";
  if (prefDistricts.includes("any") || prefDistricts.length === 0) {
    locScore = 18;
    locPassed = true;
  } else if (prefDistricts.includes(candDistrict) || myProfile.district === candidateProfile.district) {
    locScore = 20;
    locPassed = true;
  }

  // 3. Education & Profession (20 points)
  let eduScore = 15;
  let eduPassed = true;
  const prefEdu = prefs?.education?.toLowerCase() || "";
  if (prefEdu.includes("any") || prefEdu.length === 0) {
    eduScore = 18;
    eduPassed = true;
  } else if (candidateProfile.highestEducation?.toLowerCase().includes("doctor") || candidateProfile.highestEducation?.toLowerCase().includes("master") || candidateProfile.highestEducation?.toLowerCase().includes("tech")) {
    eduScore = 20;
    eduPassed = true;
  }

  // 4. Language & Cultural Heritage (20 points)
  let langScore = 15;
  let langPassed = true;
  if (
    (candidateProfile.languagesKnown || "").toLowerCase().includes("kashmiri") &&
    (myProfile.languagesKnown || "").toLowerCase().includes("kashmiri")
  ) {
    langScore = 20;
    langPassed = true;
  }

  // 5. Lifestyle & Diet (15 points)
  let lifeScore = 10;
  let lifePassed = true;
  if (candidateProfile.diet === myProfile.diet && candidateProfile.smoking === "NO") {
    lifeScore = 15;
    lifePassed = true;
  }

  const totalScore = Math.min(100, Math.round(ageScore + locScore + eduScore + langScore + lifeScore));

  return {
    totalScore,
    factors: {
      ageMatch: { score: ageScore, max: 25, label: "Age Alignment", passed: agePassed },
      locationMatch: { score: locScore, max: 20, label: "Regional Preference", passed: locPassed },
      educationMatch: { score: eduScore, max: 20, label: "Education & Profession", passed: eduPassed },
      languageMatch: { score: langScore, max: 20, label: "Language & Kashmiriyat", passed: langPassed },
      lifestyleMatch: { score: lifeScore, max: 15, label: "Lifestyle Harmony", passed: lifePassed },
    },
    explanation:
      totalScore >= 85
        ? "Exceptional mutual compatibility across regional background, educational goals, and cultural lifestyle."
        : totalScore >= 70
        ? "Strong alignment with partner preferences and shared Kashmiri values."
        : "Moderate compatibility. Review specific preferences to explore suitability.",
  };
}
