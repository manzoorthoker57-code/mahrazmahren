export * from "./brand";

export const KASHMIR_DISTRICTS = [
  "Srinagar",
  "Baramulla",
  "Anantnag",
  "Budgam",
  "Pulwama",
  "Kupwara",
  "Shopian",
  "Ganderbal",
  "Kulgam",
  "Bandipora",
  "Jammu",
  "Delhi NCR",
  "Gulf / Middle East",
  "UK / Europe",
  "North America",
  "Other Location",
] as const;

export const EDUCATION_LEVELS = [
  "Doctorate / PhD",
  "Medical (MBBS / MD / MS / MDS)",
  "Engineering (B.Tech / M.Tech)",
  "Masters (MBA / MCA / MA / M.Sc / M.Com)",
  "Chartered Accountant (CA / CFA)",
  "Law (LLB / LLM)",
  "Bachelors Degree",
  "Diploma / Vocational",
  "Higher Secondary",
] as const;

export const PROFESSIONS = [
  "Doctor / Physician / Surgeon",
  "Software Engineer / Tech Lead",
  "Government Gazetted Officer / Civil Services",
  "College Professor / Lecturer",
  "Teacher / Educator",
  "Chartered Accountant / Banker",
  "Civil / Electrical / Mechanical Engineer",
  "Business Owner / Entrepreneur",
  "Architect / Urban Planner",
  "Legal Counsel / Advocate",
  "Healthcare / Nursing / Pharmacy",
  "Research Scientist",
  "Arts / Media / Writer",
  "Other Professional",
] as const;

export const DISCOVER_PROFESSIONS = [
  "Government Employee",
  "Private Sector Employee",
  "Doctor",
  "Engineer",
  "Teacher / Professor",
  "Business Owner",
  "Lawyer",
  "Accountant",
  "IT Professional",
  "Healthcare Professional",
  "Banking Professional",
  "Entrepreneur",
  "Self Employed",
  "Student",
  "Other",
] as const;

export const MARITAL_STATUSES = [
  { value: "NEVER_MARRIED", label: "Never Married" },
  { value: "DIVORCED", label: "Divorced" },
  { value: "WIDOWED", label: "Widowed" },
  { value: "AWAITING_DIVORCE", label: "Awaiting Divorce" },
] as const;

export const CREATED_BY_OPTIONS = [
  { value: "SELF", label: "Self" },
  { value: "PARENT", label: "Parent / Wali" },
  { value: "SIBLING", label: "Sibling (Brother / Sister)" },
  { value: "GUARDIAN", label: "Guardian / Elder" },
  { value: "RELATIVE", label: "Relative / Family Friend" },
] as const;

export const INCOME_RANGES = [
  "Below ₹5 Lakhs",
  "₹5 - 10 Lakhs",
  "₹10 - 15 Lakhs",
  "₹15 - 25 Lakhs",
  "₹25 - 40 Lakhs",
  "₹40 - 70 Lakhs",
  "₹70 Lakhs+",
  "Undisclosed",
] as const;

export const PHOTO_VISIBILITY_OPTIONS = [
  { value: "ALL_MEMBERS", label: "Visible to Unlocked & Authorized Members" },
  { value: "CONNECTED_ONLY", label: "Only Mutually Accepted Matches" },
  { value: "BLURRED", label: "Hidden until Mutual Match Consent" },
  { value: "EVERYONE", label: "Visible to Everyone" },
] as const;

export const DEFAULT_FEMALE_PHOTO_PLACEHOLDER =
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400";
export const DEFAULT_MALE_PHOTO_PLACEHOLDER =
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400";

export function getDefaultProfilePlaceholder(gender?: string | null): string {
  return gender === "FEMALE"
    ? DEFAULT_FEMALE_PHOTO_PLACEHOLDER
    : DEFAULT_MALE_PHOTO_PLACEHOLDER;
}
