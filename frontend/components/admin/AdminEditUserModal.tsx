"use client";

import { useEffect, useState } from "react";
import { apiClient } from "@frontend/lib/api-client";
import { CheckCircle, Save, X } from "lucide-react";
import {
  EDUCATION_LEVELS,
  MARITAL_STATUSES,
  PROFESSIONS,
} from "@frontend/lib/constants";
import { JK_DISTRICT_LIST } from "@frontend/lib/jk-locations";

interface AdminEditUserModalProps {
  userId: string;
  onClose: () => void;
  onSaved: (updatedUserDetail: any) => void;
}

const DISTRICT_CHOICES = Array.from(
  new Set([...JK_DISTRICT_LIST, "Delhi NCR", "Gulf / Middle East", "UK / Europe", "North America", "Other Location"])
);

export function AdminEditUserModal({
  userId,
  onClose,
  onSaved,
}: AdminEditUserModalProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    countryCode: "+91",
    phone: "",
    gender: "MALE" as "MALE" | "FEMALE",
    dateOfBirth: "",
    district: "Srinagar",
    highestEducation: "Graduate",
    profession: "Other Professional",
    status: "ACTIVE",
    isVerified: false,
    isEmailVerified: true,
    maritalStatus: "NEVER_MARRIED",
    height: 170,
    profileStatus: "PUBLISHED",
    headline: "",
    familyType: "NUCLEAR",
    fathersName: "",
    mothersName: "",
    fathersOccupation: "",
    mothersOccupation: "",
    siblingsDetails: "",
  });

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      const res = await apiClient.get<{ user: any }>(`/api/admin/users/${userId}`, {
        toastError: false,
      });
      if (!active) return;
      if (res.ok && res.data?.user) {
        const u = res.data.user;
        const p = u.profile;
        setForm({
          fullName: u.fullName || "",
          email: u.email || "",
          countryCode: u.countryCode || "+91",
          phone: u.phone || "",
          gender: u.gender === "FEMALE" ? "FEMALE" : "MALE",
          dateOfBirth: u.dateOfBirth
            ? new Date(u.dateOfBirth).toISOString().slice(0, 10)
            : "",
          district: p?.district || "Srinagar",
          highestEducation: p?.highestEducation || "Graduate",
          profession: p?.profession || "Other Professional",
          status: u.status || "ACTIVE",
          isVerified: Boolean(p?.isVerified),
          isEmailVerified: Boolean(u.isEmailVerified),
          maritalStatus: p?.maritalStatus || "NEVER_MARRIED",
          height: p?.height || 170,
          profileStatus: p?.profileStatus || "PUBLISHED",
          headline: p?.headline || "",
          familyType: p?.familyType || "NUCLEAR",
          fathersName: p?.fathersName || "",
          mothersName: p?.mothersName || "",
          fathersOccupation: p?.fathersOccupation || "",
          mothersOccupation: p?.mothersOccupation || "",
          siblingsDetails: p?.siblingsDetails || "",
        });
      } else {
        setError(res.error || "Unable to load user information for editing.");
      }
      setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, [userId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await apiClient.patch<{ user: any; error?: string }>(
        `/api/admin/users/${userId}`,
        {
          fullName: form.fullName,
          email: form.email,
          countryCode: form.countryCode,
          phone: form.phone,
          gender: form.gender,
          dateOfBirth: form.dateOfBirth,
          district: form.district,
          highestEducation: form.highestEducation,
          profession: form.profession,
          status: form.status,
          isVerified: form.isVerified,
          isEmailVerified: form.isEmailVerified,
          maritalStatus: form.maritalStatus,
          height: Number(form.height),
          profileStatus: form.profileStatus,
          headline: form.headline,
          familyType: form.familyType,
          fathersName: form.fathersName,
          mothersName: form.mothersName,
          fathersOccupation: form.fathersOccupation,
          mothersOccupation: form.mothersOccupation,
          siblingsDetails: form.siblingsDetails,
        }
      );
      if (!res.ok) {
        setError(res.error || "Unable to save user updates.");
        return;
      }
      if (res.data?.user) {
        onSaved(res.data.user);
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-stone-200 shadow-2xl">
        <div className="kashmiri-gradient text-white px-6 py-5 flex items-center justify-between border-b border-amber-500/30">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-amber-300">
              Admin Edit User &middot; Audit Logged
            </span>
            <h3 className="font-serif text-xl font-bold text-amber-50">
              Edit Registered Member
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit dialog"
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5 bg-[#FAF8F5]">
          {loading ? (
            <div className="py-12 text-center text-sm font-semibold text-emerald-950">
              Loading current record...
            </div>
          ) : (
            <>
              {error && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800">
                  {error}
                </div>
              )}

              <div className="bg-white p-5 rounded-2xl border border-stone-200 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-bold uppercase tracking-wider text-stone-600 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    className="w-full p-2.5 bg-stone-50 border border-stone-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase tracking-wider text-stone-600 mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full p-2.5 bg-stone-50 border border-stone-300 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-stone-600 mb-1">
                    Mobile Number
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={form.countryCode}
                      onChange={(e) => setForm({ ...form, countryCode: e.target.value })}
                      className="w-20 p-2.5 bg-stone-50 border border-stone-300 rounded-xl"
                    />
                    <input
                      type="text"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="10-digit mobile"
                      className="flex-1 p-2.5 bg-stone-50 border border-stone-300 rounded-xl"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold uppercase tracking-wider text-stone-600 mb-1">
                      Gender *
                    </label>
                    <select
                      value={form.gender}
                      onChange={(e) =>
                        setForm({ ...form, gender: e.target.value as "MALE" | "FEMALE" })
                      }
                      className="w-full p-2.5 bg-stone-50 border border-stone-300 rounded-xl"
                    >
                      <option value="MALE">Male</option>
                      <option value="FEMALE">Female</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold uppercase tracking-wider text-stone-600 mb-1">
                      Date of Birth *
                    </label>
                    <input
                      type="date"
                      required
                      value={form.dateOfBirth}
                      onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                      className="w-full p-2.5 bg-stone-50 border border-stone-300 rounded-xl"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-stone-600 mb-1">
                    District *
                  </label>
                  <select
                    value={
                      DISTRICT_CHOICES.includes(form.district)
                        ? form.district
                        : DISTRICT_CHOICES[0]
                    }
                    onChange={(e) => setForm({ ...form, district: e.target.value })}
                    className="w-full p-2.5 bg-stone-50 border border-stone-300 rounded-xl"
                  >
                    {!DISTRICT_CHOICES.includes(form.district) && form.district && (
                      <option value={form.district}>{form.district}</option>
                    )}
                    {DISTRICT_CHOICES.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-stone-600 mb-1">
                    Education *
                  </label>
                  <input
                    type="text"
                    required
                    list="admin-education-suggestions"
                    value={form.highestEducation}
                    onChange={(e) => setForm({ ...form, highestEducation: e.target.value })}
                    className="w-full p-2.5 bg-stone-50 border border-stone-300 rounded-xl"
                  />
                  <datalist id="admin-education-suggestions">
                    {EDUCATION_LEVELS.map((ed) => (
                      <option key={ed} value={ed} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-stone-600 mb-1">
                    Profession *
                  </label>
                  <input
                    type="text"
                    required
                    list="admin-profession-suggestions"
                    value={form.profession}
                    onChange={(e) => setForm({ ...form, profession: e.target.value })}
                    className="w-full p-2.5 bg-stone-50 border border-stone-300 rounded-xl"
                  />
                  <datalist id="admin-profession-suggestions">
                    {PROFESSIONS.map((p) => (
                      <option key={p} value={p} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-stone-600 mb-1">
                    Account Status *
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full p-2.5 bg-stone-50 border border-stone-300 rounded-xl"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="PENDING_APPROVAL">PENDING_APPROVAL</option>
                    <option value="SUSPENDED">SUSPENDED</option>
                    <option value="REJECTED">REJECTED</option>
                    <option value="DEACTIVATED">DEACTIVATED</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-stone-600 mb-1">
                    Profile Status
                  </label>
                  <select
                    value={form.profileStatus}
                    onChange={(e) => setForm({ ...form, profileStatus: e.target.value })}
                    className="w-full p-2.5 bg-stone-50 border border-stone-300 rounded-xl"
                  >
                    <option value="PUBLISHED">PUBLISHED</option>
                    <option value="PENDING_REVIEW">PENDING_REVIEW</option>
                    <option value="DRAFT">DRAFT</option>
                    <option value="REJECTED">REJECTED</option>
                    <option value="SUSPENDED">SUSPENDED</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold uppercase tracking-wider text-stone-600 mb-1">
                      Marital Status
                    </label>
                    <select
                      value={form.maritalStatus}
                      onChange={(e) => setForm({ ...form, maritalStatus: e.target.value })}
                      className="w-full p-2.5 bg-stone-50 border border-stone-300 rounded-xl"
                    >
                      {MARITAL_STATUSES.map((m) => (
                        <option key={m.value} value={m.value}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold uppercase tracking-wider text-stone-600 mb-1">
                      Height (cm)
                    </label>
                    <input
                      type="number"
                      min={100}
                      max={250}
                      value={form.height}
                      onChange={(e) => setForm({ ...form, height: Number(e.target.value) })}
                      className="w-full p-2.5 bg-stone-50 border border-stone-300 rounded-xl"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <label className="flex items-center gap-2.5 p-3 rounded-xl bg-emerald-50 border border-emerald-200 cursor-pointer font-semibold text-emerald-950">
                    <input
                      type="checkbox"
                      checked={form.isVerified}
                      onChange={(e) => setForm({ ...form, isVerified: e.target.checked })}
                      className="accent-emerald-800"
                    />
                    <CheckCircle className="w-4 h-4 text-emerald-700" />
                    <span>Profile Verification Badge Granted</span>
                  </label>
                  <label className="flex items-center gap-2.5 p-3 rounded-xl bg-stone-50 border border-stone-200 cursor-pointer font-semibold text-stone-800">
                    <input
                      type="checkbox"
                      checked={form.isEmailVerified}
                      onChange={(e) =>
                        setForm({ ...form, isEmailVerified: e.target.checked })
                      }
                      className="accent-emerald-800"
                    />
                    <span>Email Marked Verified</span>
                  </label>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold uppercase tracking-wider text-stone-600 mb-1">
                    Profile Headline
                  </label>
                  <input
                    type="text"
                    value={form.headline}
                    onChange={(e) => setForm({ ...form, headline: e.target.value })}
                    className="w-full p-2.5 bg-stone-50 border border-stone-300 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-stone-600 mb-1">
                    Family Structure
                  </label>
                  <select
                    value={form.familyType}
                    onChange={(e) => setForm({ ...form, familyType: e.target.value })}
                    className="w-full p-2.5 bg-stone-50 border border-stone-300 rounded-xl"
                  >
                    <option value="NUCLEAR">Nuclear Family</option>
                    <option value="JOINT">Joint Family</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-stone-600 mb-1">
                    Father&apos;s Name
                  </label>
                  <input
                    type="text"
                    value={form.fathersName}
                    onChange={(e) => setForm({ ...form, fathersName: e.target.value })}
                    className="w-full p-2.5 bg-stone-50 border border-stone-300 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-stone-600 mb-1">
                    Mother&apos;s Name
                  </label>
                  <input
                    type="text"
                    value={form.mothersName}
                    onChange={(e) => setForm({ ...form, mothersName: e.target.value })}
                    className="w-full p-2.5 bg-stone-50 border border-stone-300 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-stone-600 mb-1">
                    Father&apos;s Occupation
                  </label>
                  <input
                    type="text"
                    value={form.fathersOccupation}
                    onChange={(e) => setForm({ ...form, fathersOccupation: e.target.value })}
                    className="w-full p-2.5 bg-stone-50 border border-stone-300 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-stone-600 mb-1">
                    Mother&apos;s Occupation
                  </label>
                  <input
                    type="text"
                    value={form.mothersOccupation}
                    onChange={(e) => setForm({ ...form, mothersOccupation: e.target.value })}
                    className="w-full p-2.5 bg-stone-50 border border-stone-300 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-stone-600 mb-1">
                    Siblings Details
                  </label>
                  <input
                    type="text"
                    value={form.siblingsDetails}
                    onChange={(e) => setForm({ ...form, siblingsDetails: e.target.value })}
                    className="w-full p-2.5 bg-stone-50 border border-stone-300 rounded-xl"
                  />
                </div>
              </div>
            </>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-stone-200 hover:bg-stone-300 text-stone-800 text-xs font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || saving}
              className="px-5 py-2.5 rounded-xl bg-[#0F382A] hover:bg-[#164E3A] text-amber-300 text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? "Saving Changes..." : "Save User Updates"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
