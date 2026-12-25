"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { apiClient } from "@frontend/lib/api-client";
import {
  User,
  GraduationCap,
  Users,
  Sliders,
  Camera,
  ChevronRight,
  ChevronLeft,
  Save,
  Sparkles,
  Lock,
  Upload,
  Star,
  RefreshCw,
  Trash2,
  Image as ImageIcon,
  CheckCircle2,
  X,
} from "lucide-react";
import {
  EDUCATION_LEVELS,
  PROFESSIONS,
  MARITAL_STATUSES,
  CREATED_BY_OPTIONS,
  INCOME_RANGES,
} from "@frontend/lib/constants";
import {
  ANY_DISTRICT_OPTION,
  ANY_EDUCATION_OPTION,
  ANY_VILLAGE_OPTION,
  JK_DISTRICT_FILTER_OPTIONS,
  PREFERRED_EDUCATION_LEVELS,
  VILLAGES_BY_DISTRICT,
  getVillagesForDistrict,
  normalizeDistrictPreference,
  normalizeEducationPreference,
  normalizeVillagePreference,
} from "@frontend/lib/jk-locations";
import { SearchableSelect } from "@frontend/components/ui/SearchableSelect";

interface UploadedPhotoItem {
  id: string;
  url: string;
  isPrimary: boolean;
  isApproved: boolean;
  caption: string | null;
  mimeType: string | null;
  fileName: string | null;
  sizeBytes: number | null;
  width: number | null;
  height: number | null;
  createdAt: string;
}

interface PendingPhotoPreview {
  localId: string;
  file: File;
  previewUrl: string;
  width: number;
  height: number;
  isPrimary: boolean;
}

const ACCEPTED_PHOTO_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);
const MAX_CLIENT_PHOTO_BYTES = 2 * 1024 * 1024;
const MIN_CLIENT_DIM = 100;
const MAX_CLIENT_DIM = 6000;
const MAX_PHOTOS_PER_PROFILE = 6;
const TOTAL_WIZARD_STEPS = 5;

function readClientImageDimensions(file: File): Promise<{ width: number; height: number; previewUrl: string }> {
  return new Promise((resolve, reject) => {
    const previewUrl = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      resolve({
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        previewUrl,
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(previewUrl);
      reject(new Error("Could not read selected image file."));
    };
    img.src = previewUrl;
  });
}

export default function ProfileWizardPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [savedMessage, setSavedMessage] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [photoSuccess, setPhotoSuccess] = useState("");

  const [photos, setPhotos] = useState<UploadedPhotoItem[]>([]);
  const [pendingPreviews, setPendingPreviews] = useState<PendingPhotoPreview[]>([]);
  const [replaceTargetId, setReplaceTargetId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const pendingPreviewsRef = useRef<PendingPhotoPreview[]>([]);

  const [formData, setFormData] = useState<any>({
    profileCreatedBy: "SELF",
    headline: "Seeking a compatible Kashmiri life partner",
    bio: "",
    maritalStatus: "NEVER_MARRIED",
    height: 170,
    physicalStatus: "NORMAL",
    highestEducation: "Graduate",
    institution: "",
    educationDetails: "",
    profession: PROFESSIONS[0],
    employmentType: "PRIVATE_SECTOR",
    employer: "",
    annualIncome: "Undisclosed",
    incomePrivate: true,
    workLocation: "",
    familyType: "NUCLEAR",
    fathersOccupation: "",
    mothersOccupation: "",
    siblingsDetails: "",
    familyLocation: "",
    familyContactPreference: "PARENTS",
    photoVisibility: "ALL_MEMBERS",
    contactVisibility: "ACCEPTED_ONLY",
    partnerPreference: {
      minAge: 22,
      maxAge: 32,
      minHeight: 155,
      maxHeight: 185,
      maritalStatus: "NEVER_MARRIED",
      districts: ANY_DISTRICT_OPTION,
      preferredVillage: ANY_VILLAGE_OPTION,
      education: ANY_EDUCATION_OPTION,
      profession: "Any",
      languages: "Kashmiri, Urdu",
      relocationPreference: "Within Kashmir",
    },
  });

  useEffect(() => {
    pendingPreviewsRef.current = pendingPreviews;
  }, [pendingPreviews]);

  useEffect(() => {
    return () => {
      for (const item of pendingPreviewsRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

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

    function replaceNullStringsForInputs(profile: Record<string, any>) {
      const out: Record<string, any> = {};
      const ignoredKeys = new Set([
        "id",
        "userId",
        "user",
        "photos",
        "partnerPreference",
        "createdAt",
        "updatedAt",
        "verifiedAt",
        "profileStatus",
        "rejectionReason",
        "viewsCount",
        "completionPercentage",
        // Deprecated historical columns omitted from active 5-step editing
        "state",
        "district",
        "city",
        "nativePlace",
        "community",
        "motherTongue",
        "languagesKnown",
        "willingnessToRelocate",
        "familyValues",
        "diet",
        "smoking",
        "drinking",
        "hobbies",
        "religiousPractice",
        "marriageIntentions",
      ]);

      for (const [key, val] of Object.entries(profile)) {
        if (ignoredKeys.has(key)) continue;
        out[key] = val === null ? "" : val;
      }
      return out;
    }

    async function loadProfile() {
      try {
        const res = await apiClient.get<{ profile: any }>("/api/profile");
        if (res.ok && res.data?.profile) {
          const profile = res.data.profile;
          const cleanedProfile = replaceNullStringsForInputs(profile);
          const rawPref = profile.partnerPreference
            ? replaceNullsWithEmptyStrings(profile.partnerPreference)
            : {};

          const normalizedDistrict = normalizeDistrictPreference(rawPref.districts);
          const normalizedVillage = normalizeVillagePreference(
            normalizedDistrict,
            rawPref.preferredVillage
          );
          const normalizedEducation = normalizeEducationPreference(rawPref.education);

          setPhotos(Array.isArray(profile.photos) ? profile.photos : []);

          setFormData((prev: any) => ({
            ...prev,
            ...cleanedProfile,
            partnerPreference: {
              ...prev.partnerPreference,
              ...rawPref,
              districts: normalizedDistrict,
              preferredVillage: normalizedVillage,
              education: normalizedEducation,
            },
          }));
        }
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, [router]);

  const buildProfilePayload = () => {
    const pref = formData.partnerPreference || {};
    const normalizedDistrict = normalizeDistrictPreference(pref.districts);
    const normalizedVillage = normalizeVillagePreference(
      normalizedDistrict,
      pref.preferredVillage
    );
    const normalizedEducation = normalizeEducationPreference(pref.education);

    return {
      profileCreatedBy: formData.profileCreatedBy || "SELF",
      headline: formData.headline ?? "",
      bio: formData.bio ?? "",
      maritalStatus: formData.maritalStatus || "NEVER_MARRIED",
      height: formData.height,
      physicalStatus: formData.physicalStatus || "NORMAL",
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
      fathersOccupation: formData.fathersOccupation ?? "",
      mothersOccupation: formData.mothersOccupation ?? "",
      siblingsDetails: formData.siblingsDetails ?? "",
      familyLocation: formData.familyLocation ?? "",
      familyContactPreference: formData.familyContactPreference ?? "PARENTS",
      photoVisibility: formData.photoVisibility || "ALL_MEMBERS",
      contactVisibility: formData.contactVisibility || "ACCEPTED_ONLY",
      partnerPreference: {
        minAge: pref.minAge,
        maxAge: pref.maxAge,
        minHeight: pref.minHeight,
        maxHeight: pref.maxHeight,
        maritalStatus: pref.maritalStatus ?? "NEVER_MARRIED",
        districts: normalizedDistrict,
        preferredVillage: normalizedVillage,
        education: normalizedEducation,
        profession: pref.profession ?? "",
        languages: pref.languages ?? "",
        relocationPreference: pref.relocationPreference ?? "",
      },
    };
  };

  const handlePreferredDistrictChange = (nextDistrict: string) => {
    setFormData((prev: any) => {
      const currentVillage = prev.partnerPreference?.preferredVillage;
      const validVillageForNewDistrict = normalizeVillagePreference(
        nextDistrict,
        currentVillage
      );
      return {
        ...prev,
        partnerPreference: {
          ...prev.partnerPreference,
          districts: nextDistrict,
          preferredVillage: validVillageForNewDistrict,
        },
      };
    });
  };

  const validateSingleClientImage = async (
    file: File
  ): Promise<{ ok: true; width: number; height: number; previewUrl: string } | { ok: false; error: string }> => {
    const mimeOk =
      ACCEPTED_PHOTO_TYPES.has(file.type.toLowerCase()) ||
      /\.(jpe?g|png|webp)$/i.test(file.name);
    if (!mimeOk) {
      return {
        ok: false,
        error: `"${file.name}" is not a supported format. Please choose JPG, JPEG, PNG, or WEBP.`,
      };
    }

    if (file.size <= 0 || file.size > MAX_CLIENT_PHOTO_BYTES) {
      return {
        ok: false,
        error: `"${file.name}" must be 2 MB or smaller.`,
      };
    }

    try {
      const { width, height, previewUrl } = await readClientImageDimensions(file);
      if (width < MIN_CLIENT_DIM || height < MIN_CLIENT_DIM) {
        URL.revokeObjectURL(previewUrl);
        return {
          ok: false,
          error: `"${file.name}" (${width}×${height}px) is too small. Minimum size is ${MIN_CLIENT_DIM}×${MIN_CLIENT_DIM}px.`,
        };
      }
      if (width > MAX_CLIENT_DIM || height > MAX_CLIENT_DIM) {
        URL.revokeObjectURL(previewUrl);
        return {
          ok: false,
          error: `"${file.name}" exceeds maximum dimensions of ${MAX_CLIENT_DIM}×${MAX_CLIENT_DIM}px.`,
        };
      }
      return { ok: true, width, height, previewUrl };
    } catch {
      return {
        ok: false,
        error: `"${file.name}" could not be loaded as a valid image.`,
      };
    }
  };

  const handleGalleryFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhotoError("");
    setPhotoSuccess("");
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (files.length === 0) return;

    const remainingSlots = MAX_PHOTOS_PER_PROFILE - (photos.length + pendingPreviews.length);
    if (remainingSlots <= 0) {
      setPhotoError(
        `You can upload up to ${MAX_PHOTOS_PER_PROFILE} profile photos. Delete or replace an existing photo first.`
      );
      return;
    }

    const filesToQueue = files.slice(0, remainingSlots);
    const nextQueued: PendingPhotoPreview[] = [];

    for (let i = 0; i < filesToQueue.length; i++) {
      const file = filesToQueue[i];
      const check = await validateSingleClientImage(file);
      if (!check.ok) {
        setPhotoError(check.error);
        continue;
      }
      nextQueued.push({
        localId: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        previewUrl: check.previewUrl,
        width: check.width,
        height: check.height,
        isPrimary: photos.length === 0 && pendingPreviews.length === 0 && nextQueued.length === 0,
      });
    }

    if (files.length > remainingSlots) {
      setPhotoError(
        `Only ${remainingSlots} additional photo slot(s) remaining (limit ${MAX_PHOTOS_PER_PROFILE}).`
      );
    }

    if (nextQueued.length > 0) {
      setPendingPreviews((prev) => [...prev, ...nextQueued]);
    }
  };

  const handleRemovePendingPreview = (localId: string) => {
    setPendingPreviews((prev) => {
      const target = prev.find((p) => p.localId === localId);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((p) => p.localId !== localId);
    });
  };

  const uploadPendingPreviews = async (): Promise<boolean> => {
    if (pendingPreviews.length === 0) return true;
    setUploadingPhotos(true);
    setPhotoError("");
    setPhotoSuccess("");

    try {
      let latestPhotos = photos;
      const uploadedLocalIds = new Set<string>();

      for (const item of pendingPreviews) {
        const fd = new FormData();
        fd.append("photo", item.file);
        fd.append("isPrimary", item.isPrimary ? "true" : "false");

        const res = await apiClient.post<{
          photos?: UploadedPhotoItem[];
          error?: string;
        }>("/api/profile/photo", fd, {
          toastSuccess: false,
        });

        if (!res.ok) {
          setPhotoError(res.error || `Failed to upload ${item.file.name}.`);
          setPendingPreviews((prev) => {
            for (const p of prev) {
              if (uploadedLocalIds.has(p.localId)) {
                URL.revokeObjectURL(p.previewUrl);
              }
            }
            return prev.filter((p) => !uploadedLocalIds.has(p.localId));
          });
          setPhotos(latestPhotos);
          return false;
        }

        uploadedLocalIds.add(item.localId);
        URL.revokeObjectURL(item.previewUrl);
        if (Array.isArray(res.data?.photos)) {
          latestPhotos = res.data.photos;
        }
      }

      setPhotos(latestPhotos);
      setPendingPreviews([]);
      setPhotoSuccess("Selected profile photo(s) uploaded and saved securely.");
      return true;
    } finally {
      setUploadingPhotos(false);
    }
  };

  const handleSetPrimaryPhoto = async (photoId: string) => {
    setPhotoError("");
    setPhotoSuccess("");
    setUploadingPhotos(true);
    try {
      const res = await apiClient.patch<{ photos?: UploadedPhotoItem[] }>(
        `/api/profile/photo/${photoId}`,
        { isPrimary: true }
      );
      if (res.ok && Array.isArray(res.data?.photos)) {
        setPhotos(res.data.photos);
        setPhotoSuccess("Primary profile photo updated.");
      }
    } finally {
      setUploadingPhotos(false);
    }
  };

  const handleTriggerReplacePhoto = (photoId: string) => {
    setPhotoError("");
    setPhotoSuccess("");
    setReplaceTargetId(photoId);
    replaceInputRef.current?.click();
  };

  const handleReplaceFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    const targetId = replaceTargetId;
    setReplaceTargetId(null);
    if (!file || !targetId) return;

    const check = await validateSingleClientImage(file);
    if (!check.ok) {
      setPhotoError(check.error);
      return;
    }
    URL.revokeObjectURL(check.previewUrl);

    setUploadingPhotos(true);
    try {
      const fd = new FormData();
      fd.append("photo", file);
      const res = await apiClient.patch<{ photos?: UploadedPhotoItem[] }>(
        `/api/profile/photo/${targetId}`,
        fd
      );
      if (res.ok && Array.isArray(res.data?.photos)) {
        setPhotos(res.data.photos);
        setPhotoSuccess("Profile photo replaced successfully.");
      }
    } finally {
      setUploadingPhotos(false);
    }
  };

  const handleDeletePhoto = async (photoId: string) => {
    setPhotoError("");
    setPhotoSuccess("");
    setUploadingPhotos(true);
    try {
      const res = await apiClient.delete<{ photos?: UploadedPhotoItem[] }>(
        `/api/profile/photo/${photoId}`
      );
      if (res.ok && Array.isArray(res.data?.photos)) {
        setPhotos(res.data.photos);
        setPhotoSuccess("Profile photo deleted.");
      }
    } finally {
      setUploadingPhotos(false);
    }
  };

  const saveCurrentStep = async (nextStep?: number, showToast = true) => {
    setSaving(true);
    setSavedMessage("");

    try {
      if (pendingPreviews.length > 0) {
        const photosUploaded = await uploadPendingPreviews();
        if (!photosUploaded) return false;
      }

      const res = await apiClient.put("/api/profile", buildProfilePayload(), {
        toastSuccess: showToast,
      });

      if (res.ok) {
        setSavedMessage("Draft saved securely.");
        setTimeout(() => setSavedMessage(""), 3000);
        if (nextStep) setStep(nextStep);
        return true;
      }
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleFinalPublish = async () => {
    setSaving(true);
    try {
      const savedOk = await saveCurrentStep(undefined, false);
      if (!savedOk) return;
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
        <p className="text-emerald-950 font-serif font-bold text-lg">
          Loading your profile wizard...
        </p>
      </div>
    );
  }

  const stepNames = [
    { num: 1, name: "Basic Details", icon: User },
    { num: 2, name: "Education & Career", icon: GraduationCap },
    { num: 3, name: "Family Background", icon: Users },
    { num: 4, name: "Partner Preferences", icon: Sliders },
    { num: 5, name: "Photos & Privacy", icon: Camera },
  ];

  const selectedPrefDistrict = normalizeDistrictPreference(
    formData.partnerPreference?.districts
  );
  const availableVillages = getVillagesForDistrict(selectedPrefDistrict);
  const isSpecificDistrictSelected = selectedPrefDistrict !== ANY_DISTRICT_OPTION;
  const districtVillageCount = isSpecificDistrictSelected
    ? (VILLAGES_BY_DISTRICT[selectedPrefDistrict]?.length ?? 0)
    : 0;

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
            disabled={saving || uploadingPhotos}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-stone-700 bg-white border border-stone-300 rounded-xl hover:bg-stone-50 transition-colors shadow-xs disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            Save Draft
          </button>
        </div>
      </div>

      {/* Wizard Progress Bar */}
      <div className="overflow-x-auto pb-2">
        <div className="flex items-center justify-between min-w-[540px] gap-2">
          {stepNames.map((s) => {
            const isDone = s.num < step;
            const isCurrent = s.num === step;

            return (
              <button
                key={s.num}
                type="button"
                onClick={() => setStep(s.num)}
                className={`flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  isCurrent
                    ? "bg-[#0F382A] text-amber-300 shadow-sm"
                    : isDone
                    ? "bg-emerald-50 text-emerald-900 border border-emerald-200"
                    : "bg-white text-stone-500 border border-stone-200 hover:border-stone-300"
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] shrink-0 ${
                    isCurrent
                      ? "bg-amber-400 text-emerald-950 font-bold"
                      : isDone
                      ? "bg-emerald-700 text-white"
                      : "bg-stone-200 text-stone-700"
                  }`}
                >
                  {isDone ? "✓" : s.num}
                </div>
                <span className="truncate">{s.name}</span>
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
              Step 1: Basic Identity &amp; Overview
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Profile Created By *
                </label>
                <select
                  value={formData.profileCreatedBy}
                  onChange={(e) =>
                    setFormData({ ...formData, profileCreatedBy: e.target.value })
                  }
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                >
                  {CREATED_BY_OPTIONS.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Marital Status *
                </label>
                <select
                  value={formData.maritalStatus}
                  onChange={(e) =>
                    setFormData({ ...formData, maritalStatus: e.target.value })
                  }
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                >
                  {MARITAL_STATUSES.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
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
                  onChange={(e) =>
                    setFormData({ ...formData, height: e.target.value })
                  }
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Physical Status
                </label>
                <select
                  value={formData.physicalStatus}
                  onChange={(e) =>
                    setFormData({ ...formData, physicalStatus: e.target.value })
                  }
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
                onChange={(e) =>
                  setFormData({ ...formData, headline: e.target.value })
                }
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
                onChange={(e) =>
                  setFormData({ ...formData, bio: e.target.value })
                }
                placeholder="Share your personal background, aspirations, and values..."
                className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
              />
            </div>
          </div>
        )}

        {/* STEP 2: EDUCATION & CAREER */}
        {step === 2 && (
          <div className="space-y-6">
            <h2 className="font-serif text-xl font-bold text-emerald-950 border-b border-stone-100 pb-3">
              Step 2: Education &amp; Career
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Highest Education *
                </label>
                <select
                  value={formData.highestEducation}
                  onChange={(e) =>
                    setFormData({ ...formData, highestEducation: e.target.value })
                  }
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                >
                  {EDUCATION_LEVELS.map((ed) => (
                    <option key={ed} value={ed}>
                      {ed}
                    </option>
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
                  onChange={(e) =>
                    setFormData({ ...formData, institution: e.target.value })
                  }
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
                  onChange={(e) =>
                    setFormData({ ...formData, profession: e.target.value })
                  }
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                >
                  {PROFESSIONS.map((pr) => (
                    <option key={pr} value={pr}>
                      {pr}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Employment Sector
                </label>
                <select
                  value={formData.employmentType}
                  onChange={(e) =>
                    setFormData({ ...formData, employmentType: e.target.value })
                  }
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
                  onChange={(e) =>
                    setFormData({ ...formData, annualIncome: e.target.value })
                  }
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                >
                  {INCOME_RANGES.map((inc) => (
                    <option key={inc} value={inc}>
                      {inc}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center pt-6">
                <label className="flex items-center gap-2 text-xs font-semibold text-stone-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.incomePrivate}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        incomePrivate: e.target.checked,
                      })
                    }
                    className="accent-emerald-800 rounded"
                  />
                  <span>Keep Annual Income confidential from public search</span>
                </label>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: FAMILY BACKGROUND */}
        {step === 3 && (
          <div className="space-y-6">
            <h2 className="font-serif text-xl font-bold text-emerald-950 border-b border-stone-100 pb-3">
              Step 3: Family Background
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Family Structure
                </label>
                <select
                  value={formData.familyType}
                  onChange={(e) =>
                    setFormData({ ...formData, familyType: e.target.value })
                  }
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                >
                  <option value="NUCLEAR">Nuclear Family</option>
                  <option value="JOINT">Joint Family</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Father&apos;s Occupation
                </label>
                <input
                  type="text"
                  value={formData.fathersOccupation}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      fathersOccupation: e.target.value,
                    })
                  }
                  placeholder="e.g. Retired Chief Engineer / Businessman"
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Mother&apos;s Occupation
                </label>
                <input
                  type="text"
                  value={formData.mothersOccupation}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      mothersOccupation: e.target.value,
                    })
                  }
                  placeholder="e.g. Homemaker / Senior Educator"
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Siblings Details
                </label>
                <input
                  type="text"
                  value={formData.siblingsDetails}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      siblingsDetails: e.target.value,
                    })
                  }
                  placeholder="e.g. 1 Elder Brother (Married), 1 Younger Sister"
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: PARTNER PREFERENCES */}
        {step === 4 && (
          <div className="space-y-6">
            <h2 className="font-serif text-xl font-bold text-emerald-950 border-b border-stone-100 pb-3">
              Step 4: Partner Preferences
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Preferred Age Range ({formData.partnerPreference.minAge} to{" "}
                  {formData.partnerPreference.maxAge} yrs)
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
                        partnerPreference: {
                          ...formData.partnerPreference,
                          minAge: e.target.value,
                        },
                      })
                    }
                    className="w-24 p-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm"
                  />
                  <span className="text-sm text-stone-500">to</span>
                  <input
                    type="number"
                    min="18"
                    max="60"
                    value={formData.partnerPreference.maxAge}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        partnerPreference: {
                          ...formData.partnerPreference,
                          maxAge: e.target.value,
                        },
                      })
                    }
                    className="w-24 p-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm"
                  />
                </div>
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
                      partnerPreference: {
                        ...formData.partnerPreference,
                        profession: e.target.value,
                      },
                    })
                  }
                  placeholder="e.g. Doctor / Engineer / Any Educated"
                  className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <SearchableSelect
                id="preferred-district-select"
                label="Preferred District"
                options={JK_DISTRICT_FILTER_OPTIONS}
                value={selectedPrefDistrict}
                onChange={handlePreferredDistrictChange}
                placeholder="Any District"
                searchPlaceholder="Search J&K district..."
                helperText="Select any of the 20 districts of Jammu & Kashmir or Any District."
              />

              <SearchableSelect
                id="preferred-education-select"
                label="Preferred Education Level"
                options={PREFERRED_EDUCATION_LEVELS}
                value={normalizeEducationPreference(
                  formData.partnerPreference?.education
                )}
                onChange={(nextEducation) =>
                  setFormData((prev: any) => ({
                    ...prev,
                    partnerPreference: {
                      ...prev.partnerPreference,
                      education: nextEducation,
                    },
                  }))
                }
                placeholder={ANY_EDUCATION_OPTION}
                searchPlaceholder="Search education level..."
                helperText="Used directly by the compatibility matching engine."
              />
            </div>

            {/* Dynamic Preferred Village Selector (populated strictly for the selected J&K district) */}
            {isSpecificDistrictSelected ? (
              <div className="p-4 sm:p-5 rounded-2xl bg-[#FAF7F0] border border-amber-200/80 space-y-2">
                <SearchableSelect
                  id="preferred-village-select"
                  label="Preferred Village"
                  badgeText={`${districtVillageCount} verified villages in ${selectedPrefDistrict}`}
                  options={availableVillages}
                  value={normalizeVillagePreference(
                    selectedPrefDistrict,
                    formData.partnerPreference?.preferredVillage
                  )}
                  onChange={(nextVillage) =>
                    setFormData((prev: any) => ({
                      ...prev,
                      partnerPreference: {
                        ...prev.partnerPreference,
                        preferredVillage: nextVillage,
                      },
                    }))
                  }
                  placeholder={ANY_VILLAGE_OPTION}
                  searchPlaceholder={`Search villages in ${selectedPrefDistrict}...`}
                  helperText={`Showing verified Government of India LGD villages exclusively inside ${selectedPrefDistrict}. Choose 'Any Village' to match across the entire district.`}
                />
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200">
                <SearchableSelect
                  id="preferred-village-select"
                  label="Preferred Village"
                  options={[ANY_VILLAGE_OPTION]}
                  value={ANY_VILLAGE_OPTION}
                  onChange={() =>
                    setFormData((prev: any) => ({
                      ...prev,
                      partnerPreference: {
                        ...prev.partnerPreference,
                        preferredVillage: ANY_VILLAGE_OPTION,
                      },
                    }))
                  }
                  placeholder={ANY_VILLAGE_OPTION}
                  helperText="Select a specific Preferred District above to narrow down to a particular village."
                />
              </div>
            )}
          </div>
        )}

        {/* STEP 5: PHOTOS & PRIVACY */}
        {step === 5 && (
          <div className="space-y-6">
            <h2 className="font-serif text-xl font-bold text-emerald-950 border-b border-stone-100 pb-3">
              Step 5: Photos &amp; Privacy Controls
            </h2>

            {/* Upload Trigger Banner */}
            <div className="p-5 sm:p-6 rounded-2xl bg-[#FAF7F0] border border-amber-300/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="font-serif text-base font-bold text-emerald-950 flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-amber-600" />
                  Profile Photo Gallery ({photos.length}/{MAX_PHOTOS_PER_PROFILE})
                </h3>
                <p className="text-xs text-stone-600">
                  Upload clear portrait photos directly from your phone gallery or computer (JPG, JPEG, PNG, WEBP · max 2 MB each · at least 100×100 px).
                </p>
              </div>

              <div className="shrink-0">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  multiple
                  onChange={handleGalleryFileSelect}
                  className="hidden"
                  data-testid="profile-photo-file-input"
                />
                <input
                  ref={replaceInputRef}
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  onChange={handleReplaceFileSelected}
                  className="hidden"
                  data-testid="profile-photo-replace-input"
                />
                <button
                  type="button"
                  disabled={uploadingPhotos || photos.length >= MAX_PHOTOS_PER_PROFILE}
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#0F382A] hover:bg-[#164E3A] text-amber-300 font-bold text-xs shadow-md transition-all disabled:opacity-50"
                >
                  <Upload className="w-4 h-4" />
                  Upload Profile Photo
                </button>
              </div>
            </div>

            {photoError && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800">
                {photoError}
              </div>
            )}

            {photoSuccess && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>{photoSuccess}</span>
              </div>
            )}

            {/* Pending Photo Previews Before Saving */}
            {pendingPreviews.length > 0 && (
              <div className="p-5 rounded-2xl border-2 border-dashed border-amber-400 bg-amber-50/40 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-emerald-950 font-serif">
                      Selected Photos Ready to Save ({pendingPreviews.length})
                    </p>
                    <p className="text-xs text-stone-600">
                      Preview your selected image(s) below, then save them permanently to your profile.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={uploadingPhotos}
                    onClick={() => uploadPendingPreviews()}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-emerald-950 text-xs font-bold shadow-sm transition-colors disabled:opacity-50"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingPhotos ? "Uploading..." : "Save Photo(s) to Gallery"}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {pendingPreviews.map((item) => (
                    <div
                      key={item.localId}
                      className="bg-white rounded-2xl border border-amber-300 overflow-hidden shadow-xs"
                    >
                      <div className="aspect-square bg-stone-100 relative">
                        <img
                          src={item.previewUrl}
                          alt={item.file.name}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          aria-label={`Remove ${item.file.name} preview`}
                          onClick={() => handleRemovePendingPreview(item.localId)}
                          className="absolute top-2 right-2 p-1.5 rounded-full bg-white/90 hover:bg-rose-50 text-stone-700 hover:text-rose-700 shadow-xs"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="p-3 space-y-2 text-xs">
                        <p className="font-semibold text-emerald-950 truncate">
                          {item.file.name}
                        </p>
                        <p className="text-[11px] text-stone-500">
                          {item.width}×{item.height} px · {Math.max(1, Math.round(item.file.size / 1024))} KB
                        </p>
                        <label className="flex items-center gap-2 text-[11px] font-semibold text-emerald-900 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={item.isPrimary}
                            onChange={(e) =>
                              setPendingPreviews((prev) =>
                                prev.map((p) =>
                                  p.localId === item.localId
                                    ? { ...p, isPrimary: e.target.checked }
                                    : e.target.checked
                                      ? { ...p, isPrimary: false }
                                      : p
                                )
                              )
                            }
                            className="accent-emerald-800"
                          />
                          <span>Set as Primary Profile Photo</span>
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Saved Persistent Photo Gallery */}
            {photos.length === 0 ? (
              <div className="p-8 rounded-2xl border border-stone-200 bg-stone-50 text-center space-y-2">
                <Camera className="w-9 h-9 text-stone-400 mx-auto" />
                <p className="font-serif font-bold text-emerald-950 text-sm">
                  No profile photos uploaded yet
                </p>
                <p className="text-xs text-stone-500 max-w-md mx-auto">
                  Click &ldquo;Upload Profile Photo&rdquo; above to add photos from your mobile gallery or computer.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {photos.map((photo, index) => (
                  <div
                    key={photo.id}
                    className={`rounded-2xl border overflow-hidden bg-white shadow-xs transition-all ${
                      photo.isPrimary
                        ? "border-amber-400 ring-2 ring-amber-200"
                        : "border-stone-200"
                    }`}
                  >
                    <div className="aspect-square bg-stone-100 relative">
                      <img
                        src={photo.url}
                        alt={photo.fileName || `Profile photo ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                      {photo.isPrimary && (
                        <span className="absolute top-2.5 left-2.5 bg-amber-400 text-emerald-950 text-[10px] font-bold px-2.5 py-1 rounded-full inline-flex items-center gap-1 shadow-xs">
                          <Star className="w-3 h-3 fill-emerald-950" />
                          Primary Photo
                        </span>
                      )}
                    </div>

                    <div className="p-3.5 space-y-3">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500">
                        <span className="truncate font-medium text-stone-700">
                          {photo.fileName || `Photo #${index + 1}`}
                        </span>
                        {photo.width && photo.height ? (
                          <span className="shrink-0">
                            {photo.width}×{photo.height}
                          </span>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {!photo.isPrimary && (
                          <button
                            type="button"
                            disabled={uploadingPhotos}
                            onClick={() => handleSetPrimaryPhoto(photo.id)}
                            className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 text-[11px] font-bold transition-colors disabled:opacity-50"
                          >
                            <Star className="w-3 h-3" />
                            Primary
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={uploadingPhotos}
                          onClick={() => handleTriggerReplacePhoto(photo.id)}
                          className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-stone-50 hover:bg-stone-100 text-stone-700 border border-stone-200 text-[11px] font-semibold transition-colors disabled:opacity-50"
                        >
                          <RefreshCw className="w-3 h-3" />
                          Replace
                        </button>
                        <button
                          type="button"
                          disabled={uploadingPhotos}
                          onClick={() => handleDeletePhoto(photo.id)}
                          aria-label={`Delete ${photo.fileName || "photo"}`}
                          className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-semibold transition-colors disabled:opacity-50"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Privacy Controls */}
            <div className="p-6 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-4">
              <div className="flex items-center gap-2 text-emerald-950 font-bold font-serif">
                <Lock className="w-5 h-5 text-emerald-800" />
                <span>Privacy &amp; Confidentiality Settings</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-stone-800 uppercase tracking-wider mb-1">
                    Photo Visibility
                  </label>
                  <select
                    value={formData.photoVisibility}
                    onChange={(e) =>
                      setFormData({ ...formData, photoVisibility: e.target.value })
                    }
                    className="w-full p-2.5 bg-white border border-stone-300 rounded-xl font-medium"
                  >
                    <option value="ALL_MEMBERS">
                      Visible to Unlocked &amp; Authorized Members
                    </option>
                    <option value="CONNECTED_ONLY">
                      Only Mutually Accepted Matches
                    </option>
                    <option value="BLURRED">
                      Hidden until Mutual Match Consent
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-stone-800 uppercase tracking-wider mb-1">
                    Contact Phone Visibility
                  </label>
                  <select
                    value={formData.contactVisibility}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        contactVisibility: e.target.value,
                      })
                    }
                    className="w-full p-2.5 bg-white border border-stone-300 rounded-xl font-medium"
                  >
                    <option value="ACCEPTED_ONLY">
                      Shared only upon mutual match
                    </option>
                    <option value="PREMIUM_ONLY">
                      Verified Premium Members Only
                    </option>
                    <option value="REQUEST_ONLY">
                      On-Demand Family Approval Only
                    </option>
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

          {step < TOTAL_WIZARD_STEPS ? (
            <button
              type="button"
              disabled={saving || uploadingPhotos}
              onClick={() => saveCurrentStep(step + 1)}
              className="inline-flex items-center gap-1.5 px-6 py-2.5 text-xs font-bold text-white bg-[#0F382A] hover:bg-[#164E3A] rounded-xl shadow-md transition-all disabled:opacity-50"
            >
              Save &amp; Next Step
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={saving || uploadingPhotos}
              onClick={handleFinalPublish}
              className="inline-flex items-center gap-2 px-8 py-3 text-sm font-bold text-emerald-950 bg-amber-400 hover:bg-amber-300 rounded-xl shadow-lg transition-transform transform hover:-translate-y-0.5 disabled:opacity-50"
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
