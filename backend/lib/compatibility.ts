import { calculateAge } from "./auth";
import {
  ANY_DISTRICT_OPTION,
  ANY_EDUCATION_OPTION,
  ANY_VILLAGE_OPTION,
  normalizeDistrictPreference,
  normalizeEducationPreference,
} from "@frontend/lib/jk-locations";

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

const EDUCATION_RANK: Record<string, number> = {
  "Below 10th": 1,
  "10th Pass": 2,
  "12th Pass": 3,
  Diploma: 4,
  Graduate: 5,
  Postgraduate: 6,
  "Master's Degree": 7,
  "Doctorate / PhD": 8,
  "Professional Degree": 8,
};

function resolveEducationRank(rawEducation?: string | null): number {
  const raw = rawEducation?.trim().toLowerCase() || "";
  if (!raw) return 5;
  const directPref = normalizeEducationPreference(raw);
  if (directPref !== ANY_EDUCATION_OPTION && EDUCATION_RANK[directPref]) {
    return EDUCATION_RANK[directPref];
  }
  if (raw.includes("phd") || raw.includes("doctor") || raw.includes("mbbs") || raw.includes("md") || raw.includes("chartered") || raw.includes("law")) {
    return 8;
  }
  if (raw.includes("master") || raw.includes("m.tech") || raw.includes("mba") || raw.includes("mca") || raw.includes("m.sc")) {
    return 7;
  }
  if (raw.includes("postgrad")) return 6;
  if (raw.includes("bachelor") || raw.includes("b.tech") || raw.includes("graduate")) return 5;
  if (raw.includes("diploma")) return 4;
  if (raw.includes("higher secondary") || raw.includes("12th")) return 3;
  if (raw.includes("10th")) return 2;
  return 5;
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
    } else if (
      Math.abs(candidateAge - prefs.minAge) <= 2 ||
      Math.abs(candidateAge - prefs.maxAge) <= 2
    ) {
      ageScore = 18;
      agePassed = true;
    } else {
      ageScore = 8;
      agePassed = false;
    }
  }

  // 2. Location / District & Village Preference (20 points)
  let locScore = 12;
  let locPassed = false;
  const prefDistrict = normalizeDistrictPreference(prefs?.districts);
  const rawLegacyDistricts = prefs?.districts?.toLowerCase() || "";
  const candDistrict = candidateProfile.district?.toLowerCase() || "";
  const prefVillage = prefs?.preferredVillage?.trim() || "";
  const hasSpecificVillage =
    prefVillage.length > 0 &&
    prefVillage.toLowerCase() !== ANY_VILLAGE_OPTION.toLowerCase() &&
    prefVillage.toLowerCase() !== "any";

  if (prefDistrict === ANY_DISTRICT_OPTION || rawLegacyDistricts.includes("any")) {
    locScore = 18;
    locPassed = true;
  } else if (
    prefDistrict.toLowerCase() === candDistrict ||
    rawLegacyDistricts.includes(candDistrict)
  ) {
    locPassed = true;
    if (hasSpecificVillage) {
      const candLocalText = `${candidateProfile.city || ""} ${candidateProfile.nativePlace || ""}`.toLowerCase();
      locScore = candLocalText.includes(prefVillage.toLowerCase()) ? 20 : 17;
    } else {
      locScore = 20;
    }
  } else if (myProfile.district && myProfile.district.toLowerCase() === candDistrict) {
    locScore = 16;
    locPassed = true;
  }

  // 3. Education & Profession Alignment (20 points)
  let eduScore = 15;
  let eduPassed = true;
  const normalizedPrefEdu = normalizeEducationPreference(prefs?.education);
  const prefProf = prefs?.profession?.trim().toLowerCase() || "";
  const candProfession = candidateProfile.profession?.toLowerCase() || "";

  if (normalizedPrefEdu === ANY_EDUCATION_OPTION) {
    eduScore = 18;
    eduPassed = true;
  } else {
    const requiredRank = EDUCATION_RANK[normalizedPrefEdu] ?? 5;
    const candidateRank = resolveEducationRank(candidateProfile.highestEducation);
    if (candidateRank >= requiredRank) {
      eduScore = 20;
      eduPassed = true;
    } else if (requiredRank - candidateRank === 1) {
      eduScore = 15;
      eduPassed = true;
    } else {
      eduScore = 10;
      eduPassed = false;
    }
  }

  if (
    prefProf &&
    !prefProf.includes("any") &&
    candProfession.includes(prefProf)
  ) {
    eduScore = Math.min(20, eduScore + 2);
  }

  // 4. Family Background & Linguistic Alignment (20 points)
  let langScore = 16;
  const langPassed = true;
  if (
    (candidateProfile.languagesKnown || "").toLowerCase().includes("kashmiri") &&
    (myProfile.languagesKnown || "").toLowerCase().includes("kashmiri")
  ) {
    langScore = 20;
  }

  // 5. Lifestyle & Marital Readiness (15 points)
  let lifeScore = 12;
  const lifePassed = true;
  if (
    (candidateProfile.maritalStatus && candidateProfile.maritalStatus === myProfile.maritalStatus) ||
    (candidateProfile.diet === myProfile.diet && candidateProfile.smoking === "NO")
  ) {
    lifeScore = 15;
  }

  const totalScore = Math.min(
    100,
    Math.round(ageScore + locScore + eduScore + langScore + lifeScore)
  );

  return {
    totalScore,
    factors: {
      ageMatch: { score: ageScore, max: 25, label: "Age Alignment", passed: agePassed },
      locationMatch: {
        score: locScore,
        max: 20,
        label: "Regional Preference",
        passed: locPassed,
      },
      educationMatch: {
        score: eduScore,
        max: 20,
        label: "Education & Profession",
        passed: eduPassed,
      },
      languageMatch: {
        score: langScore,
        max: 20,
        label: "Language & Kashmiriyat",
        passed: langPassed,
      },
      lifestyleMatch: {
        score: lifeScore,
        max: 15,
        label: "Family Harmony",
        passed: lifePassed,
      },
    },
    explanation:
      totalScore >= 85
        ? "Exceptional mutual compatibility across regional background, educational goals, and family values."
        : totalScore >= 70
        ? "Strong alignment with partner preferences and shared Kashmiri heritage."
        : "Moderate compatibility. Review specific preferences to explore suitability.",
  };
}
