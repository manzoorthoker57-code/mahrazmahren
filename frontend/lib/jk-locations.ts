import jkLocationsData from "./jk-locations.json";
import { KASHMIR_DISTRICTS } from "./constants";

export const ANY_DISTRICT_OPTION = "Any District" as const;
export const ANY_VILLAGE_OPTION = "Any Village" as const;
export const ANY_EDUCATION_OPTION = "Any Education" as const;

export const JK_DISTRICT_LIST: readonly string[] = jkLocationsData.districts;
export const JK_DISTRICT_FILTER_OPTIONS: readonly string[] = [
  ANY_DISTRICT_OPTION,
  ...jkLocationsData.districts,
];

export const EDITABLE_PROFILE_DISTRICTS: readonly string[] = Array.from(
  new Set([...jkLocationsData.districts, ...KASHMIR_DISTRICTS])
);

const EDITABLE_DISTRICT_BY_LOWER = new Map<string, string>(
  EDITABLE_PROFILE_DISTRICTS.map((d) => [d.toLowerCase(), d])
);

export function normalizeEditableProfileDistrict(raw?: string | null): string | null {
  const trimmed = raw?.trim() || "";
  if (!trimmed) return null;
  return EDITABLE_DISTRICT_BY_LOWER.get(trimmed.toLowerCase()) || null;
}

export const VILLAGES_BY_DISTRICT: Record<string, readonly string[]> =
  jkLocationsData.villagesByDistrict;

export const PREFERRED_EDUCATION_LEVELS: readonly string[] = [
  ANY_EDUCATION_OPTION,
  "Below 10th",
  "10th Pass",
  "12th Pass",
  "Diploma",
  "Graduate",
  "Postgraduate",
  "Master's Degree",
  "Doctorate / PhD",
  "Professional Degree",
];

const DISTRICT_BY_LOWER = new Map<string, string>(
  jkLocationsData.districts.map((d) => [d.toLowerCase(), d])
);

const LEGACY_EDUCATION_MAP: Record<string, string> = {
  any: ANY_EDUCATION_OPTION,
  "any education": ANY_EDUCATION_OPTION,
  "below 10th": "Below 10th",
  "10th pass": "10th Pass",
  "12th pass": "12th Pass",
  diploma: "Diploma",
  graduate: "Graduate",
  bachelors: "Graduate",
  bachelor: "Graduate",
  postgraduate: "Postgraduate",
  masters: "Master's Degree",
  "master's degree": "Master's Degree",
  doctorate: "Doctorate / PhD",
  phd: "Doctorate / PhD",
  "doctorate / phd": "Doctorate / PhD",
  professional: "Professional Degree",
  "professional degree": "Professional Degree",
};

/** Resolves a stored or user-entered preferred district to "Any District" or a canonical J&K district. */
export function normalizeDistrictPreference(raw?: string | null): string {
  const trimmed = raw?.trim() || "";
  if (!trimmed || trimmed.toLowerCase() === "any" || trimmed.toLowerCase() === "any district") {
    return ANY_DISTRICT_OPTION;
  }
  const firstSegment = trimmed.split(",")[0]?.trim() || trimmed;
  return DISTRICT_BY_LOWER.get(firstSegment.toLowerCase()) || ANY_DISTRICT_OPTION;
}

/** Resolves a canonical J&K district name for profile/filter use (null if invalid). */
export function findCanonicalDistrict(raw?: string | null): string | null {
  const trimmed = raw?.trim() || "";
  if (!trimmed) return null;
  return DISTRICT_BY_LOWER.get(trimmed.toLowerCase()) || null;
}

/** Returns selectable village options for the selected preferred district (always starts with "Any Village"). */
export function getVillagesForDistrict(district?: string | null): string[] {
  const canonicalDistrict = findCanonicalDistrict(district);
  if (!canonicalDistrict) {
    return [ANY_VILLAGE_OPTION];
  }
  const list = VILLAGES_BY_DISTRICT[canonicalDistrict] ?? [];
  return [ANY_VILLAGE_OPTION, ...list];
}

/** Validates whether a village belongs strictly to the chosen J&K district or is "Any Village". */
export function isValidVillageForDistrict(
  district?: string | null,
  village?: string | null
): boolean {
  const trimmedVillage = village?.trim() || "";
  if (
    !trimmedVillage ||
    trimmedVillage.toLowerCase() === "any" ||
    trimmedVillage.toLowerCase() === "any village"
  ) {
    return true;
  }
  const canonicalDistrict = findCanonicalDistrict(district);
  if (!canonicalDistrict) return false;
  const villages = VILLAGES_BY_DISTRICT[canonicalDistrict] ?? [];
  const lower = trimmedVillage.toLowerCase();
  return villages.some((v) => v.toLowerCase() === lower);
}

/** Normalizes preferred village against the chosen district, clearing incompatible villages to "Any Village". */
export function normalizeVillagePreference(
  district?: string | null,
  village?: string | null
): string {
  const trimmedVillage = village?.trim() || "";
  if (
    !trimmedVillage ||
    trimmedVillage.toLowerCase() === "any" ||
    trimmedVillage.toLowerCase() === "any village"
  ) {
    return ANY_VILLAGE_OPTION;
  }
  const canonicalDistrict = findCanonicalDistrict(district);
  if (!canonicalDistrict) {
    return ANY_VILLAGE_OPTION;
  }
  const villages = VILLAGES_BY_DISTRICT[canonicalDistrict] ?? [];
  const matched = villages.find((v) => v.toLowerCase() === trimmedVillage.toLowerCase());
  return matched || ANY_VILLAGE_OPTION;
}

/** Normalizes preferred education value onto the standardized dropdown list. */
export function normalizeEducationPreference(raw?: string | null): string {
  const trimmed = raw?.trim() || "";
  if (!trimmed) return ANY_EDUCATION_OPTION;
  const mapped = LEGACY_EDUCATION_MAP[trimmed.toLowerCase()];
  if (mapped) return mapped;
  const exact = PREFERRED_EDUCATION_LEVELS.find(
    (level) => level.toLowerCase() === trimmed.toLowerCase()
  );
  return exact || ANY_EDUCATION_OPTION;
}
