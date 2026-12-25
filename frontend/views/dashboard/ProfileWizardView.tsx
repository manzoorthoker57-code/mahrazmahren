"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { apiClient } from "@frontend/lib/api-client";
import {
  User,
  MapPin,
  GraduationCap,
  Users,
  Heart,
  Sliders,
  Camera,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Save,
  Sparkles,
  Lock,
} from "lucide-react";
import {
  KASHMIR_DISTRICTS,
  EDUCATION_LEVELS,
  PROFESSIONS,
  MARITAL_STATUSES,
  CREATED_BY_OPTIONS,
  INCOME_RANGES,
} from "@frontend/lib/constants";

export default function ProfileWizardPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState("");

  const [formData, setFormData] = useState<any>({
    profileCreatedBy: "SELF",
    headline: "Doctor passionate about literature and family harmony",
    bio: "Raised in Srinagar with traditional Kashmiri values. Enjoy quiet evenings, family gatherings, and mountain travels.",
    maritalStatus: "NEVER_MARRIED",
    height: 172,
    physicalStatus: "NORMAL",
    state: "Jammu & Kashmir",
    district: "Srinagar",
    city: "Rajbagh",
    nativePlace: "Downtown Srinagar",
    community: "Sunni",
    motherTongue: "Kashmiri",
    languagesKnown: "Kashmiri, Urdu, English",
    willingnessToRelocate: "WITHIN_KASHMIR",
    highestEducation: "Doctorate / PhD",
    institution: "GMC Srinagar",
    educationDetails: "MD / Post Graduation",
    profession: "Doctor / Physician / Surgeon",
    employmentType: "GOVERNMENT",
    employer: "Health & Medical Education Dept",
    annualIncome: "₹15 - 25 Lakhs",
    incomePrivate: true,
    workLocation: "Srinagar",
    familyType: "NUCLEAR",
    familyValues: "MODERATE",
    fathersOccupation: "Retired Government Officer",
    mothersOccupation: "Homemaker",
    siblingsDetails: "1 Brother, 1 Sister",
    familyLocation: "Srinagar",
    familyContactPreference: "PARENTS",
    diet: "HALAL",
    smoking: "NO",
    drinking: "NO",
    hobbies: "Reading, Trekking, Calligraphy",
    religiousPractice: "PRACTICING",
    marriageIntentions: "Looking for an understanding partner who values family unity and mutual respect.",
    photoVisibility: "ALL_MEMBERS",
    contactVisibility: "ACCEPTED_ONLY",
    photoUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80",
    partnerPreference: {
      minAge: 22,
      maxAge: 32,
      minHeight: 155,
      maxHeight: 185,
      maritalStatus: "NEVER_MARRIED",
      districts: "Srinagar, Baramulla, Anantnag, Budgam",
      education: "Bachelors or Masters",
      profession: "Educated / Professional",
      languages: "Kashmiri, Urdu",
      relocationPreference: "Within Kashmir",
      notes: "Respectful, caring individual with strong moral grounding.",
    },
  });

  useEffect(() => {
    function replaceNullsWithEmptyStrings<T extends Record<string, any>>(obj: T): Partial<T> {
      const cleaned: Record<string, any> = {};
      for (const [k, v] of Object.entries(obj)) {
        if (v !== null && v !== undefined) {
          cleaned[k] = v;
        }
      }
      return cleaned as Partial<T>;
    }

    async function loadProfile() {
      try {
        const res = await apiClient.get<{ profile: any }>("/api/profile");
        if (res.ok && res.data?.profile) {
          const profile = res.data.profile;
          const cleanedProfile = replaceNullStringsForInputs(profile);
          setFormData((prev: any) => ({
            ...prev,
            ...cleanedProfile,
            partnerPreference: {
              ...prev.partnerPreference,
              ...(profile.partnerPreference
                ? replaceNullsWithEmptyStrings(profile.partnerPreference)
                : {}),
            },
            photoUrl: profile.photos?.[0]?.url || prev.photoUrl,
          }));
        }
      } finally {
        setLoading(false);
      }
    }

    function replaceNullStringsForInputs(profile: Record<string, any>) {
      const out: Record<string, any> = {};
      for (const [key, val] of Object.entries(profile)) {
        if (
          key === "id" ||
          key === "userId" ||
          key === "user" ||
          key === "photos" ||
          key === "partnerPreference" ||
          key === "createdAt" ||
          key === "updatedAt" ||
          key === "verifiedAt" ||
          key === "profileStatus" ||
          key === "rejectionReason" ||
          key === "viewsCount" ||
          key === "completionPercentage"
        ) {
          continue;
        }
        out[key] = val === null ? "" : val;
      }
      return out;
    }

    loadProfile();
  }, [router]);

  const buildProfilePayload = () => ({
    profileCreatedBy: formData.profileCreatedBy || "SELF",
    headline: formData.headline ?? "",
    bio: formData.bio ?? "",
    maritalStatus: formData.maritalStatus || "NEVER_MARRIED",
    height: formData.height,
    physicalStatus: formData.physicalStatus || "NORMAL",
    state: formData.state ?? "Jammu & Kashmir",
    district: formData.district ?? "Srinagar",
    city: formData.city ?? "",
    nativePlace: formData.nativePlace ?? "",
    community: formData.community ?? "Sunni",
    motherTongue: formData.motherTongue ?? "Kashmiri",
    languagesKnown: formData.languagesKnown ?? "",
    willingnessToRelocate: formData.willingnessToRelocate ?? "WITHIN_KASHMIR",
    highestEducation: formData.highestEducation ?? "",
    educationDetails: formData.educationDetails ?? "",
    institution: formData.institution ?? "",
    profession: formData.profession ?? "",
    employmentType: formData.employmentType ?? "PRIVATE_SECTOR",
    employer: formData.employer ?? "",
    annualIncome: formData.annualIncome ?? "",
    incomePrivate: Boolean(formData.incomePrivate),
    workLocation: formData.workLocation ?? "",
    familyType: formData.familyType ?? "NUCLEAR",
    familyValues: formData.familyValues ?? "MODERATE",
    fathersOccupation: formData.fathersOccupation ?? "",
    mothersOccupation: formData.mothersOccupation ?? "",
    siblingsDetails: formData.siblingsDetails ?? "",
    familyLocation: formData.familyLocation ?? "",
    familyContactPreference: formData.familyContactPreference ?? "PARENTS",
    diet: formData.diet ?? "HALAL",
    smoking: formData.smoking ?? "NO",
    drinking: formData.drinking ?? "NO",
    hobbies: formData.hobbies ?? "",
    religiousPractice: formData.religiousPractice ?? "PRACTICING",
    marriageIntentions: formData.marriageIntentions ?? "",
    photoVisibility: formData.photoVisibility || "ALL_MEMBERS",
    contactVisibility: formData.contactVisibility || "ACCEPTED_ONLY",
    partnerPreference: formData.partnerPreference
      ? {
          minAge: formData.partnerPreference.minAge,
          maxAge: formData.partnerPreference.maxAge,
          minHeight: formData.partnerPreference.minHeight,
          maxHeight: formData.partnerPreference.maxHeight,
          maritalStatus: formData.partnerPreference.maritalStatus ?? "NEVER_MARRIED",
          districts: formData.partnerPreference.districts ?? "",
          education: formData.partnerPreference.education ?? "",
          profession: formData.partnerPreference.profession ?? "",
          languages: formData.partnerPreference.languages ?? "",
          relocationPreference: formData.partnerPreference.relocationPreference ?? "",
          notes: formData.partnerPreference.notes ?? "",
        }
      : undefined,
  });

  const saveCurrentStep = async (nextStep?: number, showToast = true) => {
    setSaving(true);
    setSavedMessage("");

    try {
      const res = await apiClient.put("/api/profile", buildProfilePayload(), {
        toastSuccess: showToast,
      });

      if (res.ok && step === 7 && formData.photoUrl) {
        await apiClient.post(
          "/api/profile/photo",
          { url: formData.photoUrl, isPrimary: true },
          { toastSuccess: false }
        );
      }

      if (res.ok) {
        setSavedMessage("Draft saved securely.");
        setTimeout(() => setSavedMessage(""), 3000);
        if (nextStep) setStep(nextStep);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleFinalPublish = async () => {
    setSaving(true);
    await saveCurrentStep(undefined, false);
    try {
      const res = await apiClient.post("/api/profile/publish");
      if (res.ok) {
        router.push("/dashboard?published=true");
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center">
        <p className="text-emerald-950 font-serif font-bold text-lg">Loading your profile wizard...</p>
      </div>
    );
  }

  const stepNames = [
    { num: 1, name: "Basic Details", icon: User },
    { num: 2, name: "Kashmiri Roots", icon: MapPin },
    { num: 3, name: "Education & Career", icon: GraduationCap },
    { num: 4, name: "Family Background", icon: Users },
    { num: 5, name: "Lifestyle & Faith", icon: Heart },
    { num: 6, name: "Partner Preferences", icon: Sliders },
    { num: 7, name: "Photos & Privacy", icon: Camera },
  ];

  return (
    <div className="max-w-4xl mx-auto py-12 px-4 sm:px-6 lg:px-8 space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-200 pb-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-amber-700 bg-amber-100 px-3 py-1 rounded-full">
            Matrimonial Profile Builder
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-emerald-950 mt-1">
            Build Your Kashmiri Profile
          </h1>
        </div>

        <div className="flex items-center gap-3">
          {savedMessage && (
            <span className="text-xs font-semibold text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
              {savedMessage}
            </span>
          )}
          <button
            type="button"
            onClick={() => saveCurrentStep()}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-stone-700 bg-white border border-stone-300 rounded-xl hover:bg-stone-50 transition-colors shadow-xs"
          >
            <Save className="w-3.5 h-3.5" />
            Save Draft
          </button>
        </div>
      </div>

      {/* Wizard Progress Bar */}
      <div className="overflow-x-auto pb-2">
        <div className="flex items-center justify-between min-w-[620px] gap-2">
          {stepNames.map((s) => {
            const Icon = s.icon;
            const isDone = s.num < step;
            const isCurrent = s.num === step;

            return (
              <button
                key={s.num}
                onClick={() => setStep(s.num)}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                  isCurrent
                    ? "bg-[#0F382A] text-amber-300 shadow-sm"
                    : isDone
                    ? "bg-emerald-50 text-emerald-900 border border-emerald-200"
                    : "bg-white text-stone-500 border border-stone-200"
                }`}
              >
                <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                  isCurrent ? "bg-amber-400 text-emerald-950 font-bold" : isDone ? "bg-emerald-700 text-white" : "bg-stone-200 text-stone-700"
                }`}>
                  {isDone ? "✓" : s.num}
                </div>
                <span>{s.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Wizard Form Container */}
      <div className="bg-white p-6 sm:p-10 rounded-3xl border border-stone-200 shadow-sm space-y-6">
        {/* STEP 1: BASIC DETAILS */}
        {step === 1 && (
          <div className="space-y-6">
            <h2 className="font-serif text-xl font-bold text-emerald-950 border-b border-stone-100 pb-3">
              Step 1: Basic Identity & Overview
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Profile Created By *
                </label>
                <select
                  value={formData.profileCreatedBy}
                  onChange={(e) => setFormData({ ...formData, profileCreatedBy: e.target.value })}
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                >
                  {CREATED_BY_OPTIONS.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Marital Status *
                </label>
                <select
                  value={formData.maritalStatus}
                  onChange={(e) => setFormData({ ...formData, maritalStatus: e.target.value })}
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                >
                  {MARITAL_STATUSES.map((m) => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Height (in cm) * (e.g. 172 cm ≈ 5 ft 8 in)
                </label>
                <input
                  type="number"
                  min="135"
                  max="220"
                  value={formData.height}
                  onChange={(e) => setFormData({ ...formData, height: e.target.value })}
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Physical Status
                </label>
                <select
                  value={formData.physicalStatus}
                  onChange={(e) => setFormData({ ...formData, physicalStatus: e.target.value })}
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                >
                  <option value="NORMAL">Normal</option>
                  <option value="PHYSICALLY_CHALLENGED">Physically Challenged</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                Profile Headline *
              </label>
              <input
                type="text"
                value={formData.headline}
                onChange={(e) => setFormData({ ...formData, headline: e.target.value })}
                placeholder="A brief one-line introduction"
                className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                About Yourself / Introduction *
              </label>
              <textarea
                rows={4}
                value={formData.bio}
                onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                placeholder="Share your personal background, aspirations, and values..."
                className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
              />
            </div>
          </div>
        )}

        {/* STEP 2: KASHMIRI IDENTITY & LOCATION */}
        {step === 2 && (
          <div className="space-y-6">
            <h2 className="font-serif text-xl font-bold text-emerald-950 border-b border-stone-100 pb-3">
              Step 2: Kashmiri Roots & Location
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Kashmiri District *
                </label>
                <select
                  value={formData.district}
                  onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                >
                  {KASHMIR_DISTRICTS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  City / Town / Tehsil
                </label>
                <input
                  type="text"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  placeholder="e.g. Rajbagh / Sopore / Mattan"
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Ancestral / Native Place (Optional)
                </label>
                <input
                  type="text"
                  value={formData.nativePlace}
                  onChange={(e) => setFormData({ ...formData, nativePlace: e.target.value })}
                  placeholder="e.g. Downtown Srinagar, Tral, etc."
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Community / Cultural Background
                </label>
                <input
                  type="text"
                  value={formData.community}
                  onChange={(e) => setFormData({ ...formData, community: e.target.value })}
                  placeholder="e.g. Sunni / Sunni Syed / Kashmiri Muslim"
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Languages Spoken
                </label>
                <input
                  type="text"
                  value={formData.languagesKnown}
                  onChange={(e) => setFormData({ ...formData, languagesKnown: e.target.value })}
                  placeholder="e.g. Kashmiri, Urdu, English"
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Willingness to Relocate
                </label>
                <select
                  value={formData.willingnessToRelocate}
                  onChange={(e) => setFormData({ ...formData, willingnessToRelocate: e.target.value })}
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                >
                  <option value="WITHIN_KASHMIR">Preferably within Kashmir</option>
                  <option value="ACROSS_INDIA">Open across India (Delhi, Bangalore, etc.)</option>
                  <option value="ABROAD">Open to Relocating Abroad (Gulf, UK, USA)</option>
                  <option value="OPEN">Flexible / Open to Discussion</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: EDUCATION & PROFESSION */}
        {step === 3 && (
          <div className="space-y-6">
            <h2 className="font-serif text-xl font-bold text-emerald-950 border-b border-stone-100 pb-3">
              Step 3: Education & Career
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Highest Education *
                </label>
                <select
                  value={formData.highestEducation}
                  onChange={(e) => setFormData({ ...formData, highestEducation: e.target.value })}
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                >
                  {EDUCATION_LEVELS.map((ed) => (
                    <option key={ed} value={ed}>{ed}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Institution / University
                </label>
                <input
                  type="text"
                  value={formData.institution}
                  onChange={(e) => setFormData({ ...formData, institution: e.target.value })}
                  placeholder="e.g. NIT Srinagar / Kashmir University / SKIMS"
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Profession *
                </label>
                <select
                  value={formData.profession}
                  onChange={(e) => setFormData({ ...formData, profession: e.target.value })}
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                >
                  {PROFESSIONS.map((pr) => (
                    <option key={pr} value={pr}>{pr}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Employment Sector
                </label>
                <select
                  value={formData.employmentType}
                  onChange={(e) => setFormData({ ...formData, employmentType: e.target.value })}
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                >
                  <option value="GOVERNMENT">Government Service</option>
                  <option value="PRIVATE_SECTOR">Private Corporate</option>
                  <option value="BUSINESS">Business / Self-Employed</option>
                  <option value="NOT_WORKING">Currently Not Working</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Annual Income Range
                </label>
                <select
                  value={formData.annualIncome}
                  onChange={(e) => setFormData({ ...formData, annualIncome: e.target.value })}
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                >
                  {INCOME_RANGES.map((inc) => (
                    <option key={inc} value={inc}>{inc}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center pt-6">
                <label className="flex items-center gap-2 text-xs font-semibold text-stone-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.incomePrivate}
                    onChange={(e) => setFormData({ ...formData, incomePrivate: e.target.checked })}
                    className="accent-emerald-800 rounded"
                  />
                  <span>Keep Annual Income confidential from public search</span>
                </label>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: FAMILY DETAILS */}
        {step === 4 && (
          <div className="space-y-6">
            <h2 className="font-serif text-xl font-bold text-emerald-950 border-b border-stone-100 pb-3">
              Step 4: Family Details
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Family Structure
                </label>
                <select
                  value={formData.familyType}
                  onChange={(e) => setFormData({ ...formData, familyType: e.target.value })}
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                >
                  <option value="NUCLEAR">Nuclear Family</option>
                  <option value="JOINT">Joint Family</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Family Values
                </label>
                <select
                  value={formData.familyValues}
                  onChange={(e) => setFormData({ ...formData, familyValues: e.target.value })}
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                >
                  <option value="MODERATE">Moderate & Balanced</option>
                  <option value="TRADITIONAL">Traditional Kashmiri</option>
                  <option value="RELIGIOUS">Strictly Religious</option>
                  <option value="LIBERAL">Liberal</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Father&apos;s Occupation
                </label>
                <input
                  type="text"
                  value={formData.fathersOccupation}
                  onChange={(e) => setFormData({ ...formData, fathersOccupation: e.target.value })}
                  placeholder="e.g. Retired Chief Engineer / Businessman"
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Mother&apos;s Occupation
                </label>
                <input
                  type="text"
                  value={formData.mothersOccupation}
                  onChange={(e) => setFormData({ ...formData, mothersOccupation: e.target.value })}
                  placeholder="e.g. Homemaker / Senior Educator"
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                Siblings Details
              </label>
              <input
                type="text"
                value={formData.siblingsDetails}
                onChange={(e) => setFormData({ ...formData, siblingsDetails: e.target.value })}
                placeholder="e.g. 1 Elder Brother (Married), 1 Younger Sister"
                className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
              />
            </div>
          </div>
        )}

        {/* STEP 5: LIFESTYLE & FAITH */}
        {step === 5 && (
          <div className="space-y-6">
            <h2 className="font-serif text-xl font-bold text-emerald-950 border-b border-stone-100 pb-3">
              Step 5: Lifestyle, Faith & Expectations
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Dietary Habits
                </label>
                <select
                  value={formData.diet}
                  onChange={(e) => setFormData({ ...formData, diet: e.target.value })}
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                >
                  <option value="HALAL">Halal Only</option>
                  <option value="VEGETARIAN">Vegetarian</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Smoking
                </label>
                <select
                  value={formData.smoking}
                  onChange={(e) => setFormData({ ...formData, smoking: e.target.value })}
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                >
                  <option value="NO">Non-Smoker</option>
                  <option value="OCCASIONALLY">Occasionally</option>
                  <option value="YES">Yes</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Religious Practice
                </label>
                <select
                  value={formData.religiousPractice}
                  onChange={(e) => setFormData({ ...formData, religiousPractice: e.target.value })}
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                >
                  <option value="PRACTICING">Regular / Practicing</option>
                  <option value="MODERATE">Moderate</option>
                  <option value="SPIRITUAL">Spiritual</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                Hobbies & Cultural Passions
              </label>
              <input
                type="text"
                value={formData.hobbies}
                onChange={(e) => setFormData({ ...formData, hobbies: e.target.value })}
                placeholder="e.g. Kashmiri cuisine, hiking, Urdu poetry, photography"
                className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                Marriage Intentions & Mutual Expectations
              </label>
              <textarea
                rows={3}
                value={formData.marriageIntentions}
                onChange={(e) => setFormData({ ...formData, marriageIntentions: e.target.value })}
                placeholder="What are you hoping to cultivate in your marital alliance?"
                className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
              />
            </div>
          </div>
        )}

        {/* STEP 6: PARTNER PREFERENCES */}
        {step === 6 && (
          <div className="space-y-6">
            <h2 className="font-serif text-xl font-bold text-emerald-950 border-b border-stone-100 pb-3">
              Step 6: Partner Preferences
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Preferred Age Range ({formData.partnerPreference.minAge} to {formData.partnerPreference.maxAge} yrs)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min="18"
                    max="60"
                    value={formData.partnerPreference.minAge}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        partnerPreference: { ...formData.partnerPreference, minAge: e.target.value },
                      })
                    }
                    className="w-24 p-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm"
                  />
                  <span>to</span>
                  <input
                    type="number"
                    min="18"
                    max="60"
                    value={formData.partnerPreference.maxAge}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        partnerPreference: { ...formData.partnerPreference, maxAge: e.target.value },
                      })
                    }
                    className="w-24 p-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Preferred Districts
                </label>
                <input
                  type="text"
                  value={formData.partnerPreference.districts}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      partnerPreference: { ...formData.partnerPreference, districts: e.target.value },
                    })
                  }
                  placeholder="e.g. Srinagar, Baramulla, Anantnag, Any"
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Preferred Education Level
                </label>
                <input
                  type="text"
                  value={formData.partnerPreference.education}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      partnerPreference: { ...formData.partnerPreference, education: e.target.value },
                    })
                  }
                  placeholder="e.g. Bachelors / Masters / Professional"
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Preferred Profession
                </label>
                <input
                  type="text"
                  value={formData.partnerPreference.profession}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      partnerPreference: { ...formData.partnerPreference, profession: e.target.value },
                    })
                  }
                  placeholder="e.g. Doctor / Engineer / Any Educated"
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                Special Compatibility Notes
              </label>
              <textarea
                rows={2}
                value={formData.partnerPreference.notes}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    partnerPreference: { ...formData.partnerPreference, notes: e.target.value },
                  })
                }
                placeholder="Any special values or considerations..."
                className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
              />
            </div>
          </div>
        )}

        {/* STEP 7: PHOTOS & PRIVACY */}
        {step === 7 && (
          <div className="space-y-6">
            <h2 className="font-serif text-xl font-bold text-emerald-950 border-b border-stone-100 pb-3">
              Step 7: Photographs & Privacy Controls
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-start">
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Profile Portrait URL *
                </label>
                <input
                  type="url"
                  value={formData.photoUrl}
                  onChange={(e) => setFormData({ ...formData, photoUrl: e.target.value })}
                  placeholder="https://example.com/photo.jpg"
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                />
                <p className="text-[11px] text-stone-500 mt-1">
                  Provide an image link or portrait URL. In production, direct S3 private uploads are enabled.
                </p>
              </div>

              <div className="flex flex-col items-center justify-center p-4 bg-stone-50 rounded-2xl border border-stone-200">
                <p className="text-xs font-bold text-stone-700 mb-2">Live Portrait Preview</p>
                <div className="w-32 h-32 rounded-2xl overflow-hidden bg-stone-200 border-2 border-amber-400 shadow-md">
                  <img
                    src={formData.photoUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400"}
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>

            <div className="p-6 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-4">
              <div className="flex items-center gap-2 text-emerald-950 font-bold font-serif">
                <Lock className="w-5 h-5 text-emerald-800" />
                <span>Privacy & Confidentiality Settings</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-stone-800 uppercase tracking-wider mb-1">
                    Photo Visibility
                  </label>
                  <select
                    value={formData.photoVisibility}
                    onChange={(e) => setFormData({ ...formData, photoVisibility: e.target.value })}
                    className="w-full p-2.5 bg-white border border-stone-300 rounded-xl font-medium"
                  >
                    <option value="ALL_MEMBERS">Visible to All Authenticated Members</option>
                    <option value="CONNECTED_ONLY">Only Mutually Accepted Matches</option>
                    <option value="BLURRED">Blurred until explicit consent</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-stone-800 uppercase tracking-wider mb-1">
                    Contact Phone Visibility
                  </label>
                  <select
                    value={formData.contactVisibility}
                    onChange={(e) => setFormData({ ...formData, contactVisibility: e.target.value })}
                    className="w-full p-2.5 bg-white border border-stone-300 rounded-xl font-medium"
                  >
                    <option value="ACCEPTED_ONLY">Shared only upon mutual match</option>
                    <option value="PREMIUM_ONLY">Verified Premium Members Only</option>
                    <option value="REQUEST_ONLY">On-Demand Family Approval Only</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Wizard Navigation Footer */}
        <div className="pt-6 border-t border-stone-200 flex items-center justify-between">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep(step - 1)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-xl disabled:opacity-40 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </button>

          {step < 7 ? (
            <button
              type="button"
              disabled={saving}
              onClick={() => saveCurrentStep(step + 1)}
              className="inline-flex items-center gap-1.5 px-6 py-2.5 text-xs font-bold text-white bg-[#0F382A] hover:bg-[#164E3A] rounded-xl shadow-md transition-all"
            >
              Save & Next Step
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={handleFinalPublish}
              className="inline-flex items-center gap-2 px-8 py-3 text-sm font-bold text-emerald-950 bg-amber-400 hover:bg-amber-300 rounded-xl shadow-lg transition-transform transform hover:-translate-y-0.5"
            >
              <Sparkles className="w-4 h-4 text-emerald-950" />
              Publish Profile Now
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
