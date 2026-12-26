"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiClient } from "@frontend/lib/api-client";
import { BRAND_NAME } from "@frontend/lib/brand";
import { PHOTO_VISIBILITY_OPTIONS } from "@frontend/lib/constants";
import {
  Lock,
  Download,
  AlertTriangle,
  CheckCircle2,
  Bell,
  Eye,
  Shield,
  Trash2,
} from "lucide-react";

interface SettingsClientProps {
  user: any;
}

export function SettingsClient({ user }: SettingsClientProps) {
  const router = useRouter();
  const [photoVisibility, setPhotoVisibility] = useState(
    user.profile?.photoVisibility || "ALL_MEMBERS"
  );
  const [contactVisibility, setContactVisibility] = useState(
    user.profile?.contactVisibility || "ACCEPTED_ONLY"
  );
  const [incomePrivate, setIncomePrivate] = useState(
    user.profile?.incomePrivate ?? true
  );
  const [emailAlerts, setEmailAlerts] = useState(
    user.notificationPref?.emailAlerts ?? true
  );
  const [interestAlerts, setInterestAlerts] = useState(
    user.notificationPref?.interestAlerts ?? true
  );
  const [messageAlerts, setMessageAlerts] = useState(
    user.notificationPref?.messageAlerts ?? true
  );
  const [matchAlerts, setMatchAlerts] = useState(
    user.notificationPref?.matchAlerts ?? true
  );
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSavePrivacy = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedSuccess(false);

    try {
      const res = await apiClient.put("/api/profile", {
        photoVisibility,
        contactVisibility,
        incomePrivate,
      });

      if (res.ok) {
        setSavedSuccess(true);
        router.refresh();
        setTimeout(() => setSavedSuccess(false), 3000);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSaveNotificationPrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      const res = await apiClient.put("/api/user/preferences", {
        emailAlerts,
        interestAlerts,
        messageAlerts,
        matchAlerts,
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setSavingPrefs(false);
    }
  };

  const [confirmMode, setConfirmMode] = useState<"none" | "deactivate" | "delete">("none");
  const [deletionReason, setDeletionReason] = useState("");
  const [accountActionBusy, setAccountActionBusy] = useState(false);

  const handleDeactivate = async () => {
    if (accountActionBusy) return;
    setAccountActionBusy(true);
    try {
      const res = await apiClient.post("/api/user/status", { action: "DEACTIVATE" });
      if (res.ok) {
        router.push("/login");
        router.refresh();
      }
    } finally {
      setAccountActionBusy(false);
    }
  };

  const handleDeleteRequest = async () => {
    if (accountActionBusy) return;
    setAccountActionBusy(true);
    try {
      const res = await apiClient.post("/api/user/status", {
        action: "REQUEST_DELETION",
        reason: deletionReason.trim() || `Account deletion requested by user`,
      });
      if (res.ok) {
        setConfirmMode("none");
        setDeletionReason("");
        router.refresh();
      }
    } finally {
      setAccountActionBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Privacy Controls Form */}
      <form onSubmit={handleSavePrivacy} className="bg-white p-6 sm:p-8 rounded-3xl border border-stone-200 shadow-xs space-y-6">
        <div className="flex items-center gap-3 border-b border-stone-100 pb-4">
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-900">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-serif font-bold text-lg text-emerald-950">
              Visibility & Privacy Shields
            </h3>
            <p className="text-xs text-stone-500">
              Control the accessibility of your sensitive matrimonial records
            </p>
          </div>
        </div>

        {savedSuccess && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>Privacy preferences updated successfully.</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs sm:text-sm">
          <div>
            <label className="block font-bold text-stone-700 uppercase tracking-wider text-xs mb-1.5">
              Portrait Photo Visibility
            </label>
            <select
              value={photoVisibility}
              onChange={(e) => setPhotoVisibility(e.target.value)}
              className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl font-medium outline-hidden"
            >
              {PHOTO_VISIBILITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-stone-700 uppercase tracking-wider text-xs mb-1.5">
              Contact Phone & Email Visibility
            </label>
            <select
              value={contactVisibility}
              onChange={(e) => setContactVisibility(e.target.value)}
              className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl font-medium outline-hidden"
            >
              <option value="ACCEPTED_ONLY">Shared only upon mutual match</option>
              <option value="PREMIUM_ONLY">Verified Premium Members Only</option>
              <option value="REQUEST_ONLY">On-Demand Family Approval Only</option>
            </select>
          </div>
        </div>

        <div className="pt-2">
          <label className="flex items-center gap-2 text-xs font-semibold text-stone-700 cursor-pointer">
            <input
              type="checkbox"
              checked={incomePrivate}
              onChange={(e) => setIncomePrivate(e.target.checked)}
              className="accent-emerald-800 rounded"
            />
            <span>Conceal Annual Income range from public discovery cards</span>
          </label>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl font-bold text-xs text-white bg-[#0F382A] hover:bg-[#164E3A] transition-colors shadow-xs"
          >
            {saving ? "Saving Changes..." : "Save Privacy Preferences"}
          </button>
        </div>
      </form>

      {/* Notification Alert Preferences */}
      <form
        onSubmit={handleSaveNotificationPrefs}
        className="bg-white p-6 sm:p-8 rounded-3xl border border-stone-200 shadow-xs space-y-5"
      >
        <div className="flex items-center gap-3 border-b border-stone-100 pb-4">
          <div className="p-2.5 rounded-xl bg-amber-50 text-amber-900">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-serif font-bold text-lg text-emerald-950">
              Matrimonial Notification Alerts
            </h3>
            <p className="text-xs text-stone-500">
              Choose which matchmaking updates appear in your alert feed
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <label className="flex items-center gap-2.5 p-3 rounded-xl border border-stone-200 bg-stone-50/70 cursor-pointer">
            <input
              type="checkbox"
              checked={interestAlerts}
              onChange={(e) => setInterestAlerts(e.target.checked)}
              className="accent-emerald-800 rounded"
            />
            <span className="font-semibold text-stone-700">New Interest &amp; Alliance Requests</span>
          </label>
          <label className="flex items-center gap-2.5 p-3 rounded-xl border border-stone-200 bg-stone-50/70 cursor-pointer">
            <input
              type="checkbox"
              checked={matchAlerts}
              onChange={(e) => setMatchAlerts(e.target.checked)}
              className="accent-emerald-800 rounded"
            />
            <span className="font-semibold text-stone-700">Mutual Match Confirmations</span>
          </label>
          <label className="flex items-center gap-2.5 p-3 rounded-xl border border-stone-200 bg-stone-50/70 cursor-pointer">
            <input
              type="checkbox"
              checked={messageAlerts}
              onChange={(e) => setMessageAlerts(e.target.checked)}
              className="accent-emerald-800 rounded"
            />
            <span className="font-semibold text-stone-700">Direct Family Messages</span>
          </label>
          <label className="flex items-center gap-2.5 p-3 rounded-xl border border-stone-200 bg-stone-50/70 cursor-pointer">
            <input
              type="checkbox"
              checked={emailAlerts}
              onChange={(e) => setEmailAlerts(e.target.checked)}
              className="accent-emerald-800 rounded"
            />
            <span className="font-semibold text-stone-700">Account &amp; Security Digests</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={savingPrefs}
          className="px-6 py-2.5 rounded-xl font-bold text-xs text-white bg-[#0A2A1E] hover:bg-[#144634] transition-colors shadow-xs"
        >
          {savingPrefs ? "Saving Alerts..." : "Save Notification Preferences"}
        </button>
      </form>

      {/* Data Export Box */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-stone-200 shadow-xs space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-amber-50 text-amber-900">
            <Download className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-serif font-bold text-lg text-emerald-950">
              Download Profile & Activity Data
            </h3>
            <p className="text-xs text-stone-500">
              Download a full portable archive of your matrimonial profile, preferences, and records
            </p>
          </div>
        </div>

        <p className="text-xs text-stone-600 leading-relaxed">
          In compliance with digital privacy standards, you can download a complete JSON copy of your profile attributes, uploaded photos references, and interactions.
        </p>

        <a
          href="/api/user/export"
          download
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs text-stone-800 bg-stone-100 hover:bg-stone-200 transition-colors"
        >
          <Download className="w-4 h-4" />
          Export My Data (JSON)
        </a>
      </div>

      {/* Account Deactivation & Deletion Section */}
      <div className="bg-red-50/60 p-6 sm:p-8 rounded-3xl border border-red-200 shadow-xs space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-red-100 text-red-900">
            <AlertTriangle className="w-5 h-5 text-red-800" />
          </div>
          <div>
            <h3 className="font-serif font-bold text-lg text-red-950">
              Account Deactivation & Deletion
            </h3>
            <p className="text-xs text-red-700">
              Temporarily hide your profile or request permanent removal
            </p>
          </div>
        </div>

        <p className="text-xs text-stone-700 leading-relaxed">
          If you have finalized an alliance or wish to pause matchmaking, you may deactivate your profile or initiate a permanent account purge.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            disabled={accountActionBusy}
            onClick={() =>
              setConfirmMode((prev) => (prev === "deactivate" ? "none" : "deactivate"))
            }
            className="px-5 py-2.5 rounded-xl font-bold text-xs text-stone-800 bg-white border border-stone-300 hover:bg-stone-50 disabled:opacity-50"
          >
            Temporarily Deactivate Account
          </button>
          <button
            type="button"
            disabled={accountActionBusy}
            onClick={() =>
              setConfirmMode((prev) => (prev === "delete" ? "none" : "delete"))
            }
            className="px-5 py-2.5 rounded-xl font-bold text-xs text-white bg-red-800 hover:bg-red-900 flex items-center gap-1.5 shadow-xs disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Request Permanent Deletion
          </button>
        </div>

        {confirmMode === "deactivate" && (
          <div className="p-4 bg-white rounded-2xl border border-amber-300 space-y-3">
            <p className="text-xs font-semibold text-stone-800">
              Are you sure you want to temporarily deactivate your profile? You will be hidden from discovery searches until reactivated.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmMode("none")}
                className="px-4 py-2 rounded-xl text-xs font-bold text-stone-600 bg-stone-100 hover:bg-stone-200"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={accountActionBusy}
                onClick={handleDeactivate}
                className="px-4 py-2 rounded-xl text-xs font-bold text-emerald-950 bg-amber-400 hover:bg-amber-300 disabled:opacity-50"
              >
                {accountActionBusy ? "Deactivating..." : "Confirm Deactivation"}
              </button>
            </div>
          </div>
        )}

        {confirmMode === "delete" && (
          <div className="p-4 bg-white rounded-2xl border border-red-300 space-y-3">
            <label className="block text-xs font-semibold text-red-950">
              Reason for account deletion request (optional):
            </label>
            <input
              type="text"
              value={deletionReason}
              onChange={(e) => setDeletionReason(e.target.value)}
              placeholder={`e.g. Found partner on ${BRAND_NAME}, Personal reason`}
              className="w-full p-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs outline-hidden"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmMode("none")}
                className="px-4 py-2 rounded-xl text-xs font-bold text-stone-600 bg-stone-100 hover:bg-stone-200"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={accountActionBusy}
                onClick={handleDeleteRequest}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-red-800 hover:bg-red-900 disabled:opacity-50"
              >
                {accountActionBusy ? "Submitting..." : "Submit Deletion Request"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
