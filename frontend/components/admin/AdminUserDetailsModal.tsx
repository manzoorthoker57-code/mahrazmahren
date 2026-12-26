"use client";

import { useEffect, useState } from "react";
import { apiClient } from "@frontend/lib/api-client";
import {
  Coins,
  CreditCard,
  Edit,
  GraduationCap,
  Image as ImageIcon,
  Mail,
  MapPin,
  Phone,
  Shield,
  Sliders,
  Unlock,
  User,
  Users,
  X,
} from "lucide-react";
import {
  PACKAGE_PURCHASE_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  type PackagePurchaseStatusValue,
  type PaymentMethodValue,
} from "@frontend/lib/payment-config";

interface AdminUserDetailsModalProps {
  userId: string;
  onClose: () => void;
  onOpenEdit: (userDetail: any) => void;
}

export function AdminUserDetailsModal({
  userId,
  onClose,
  onOpenEdit,
}: AdminUserDetailsModalProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [detail, setDetail] = useState<any | null>(null);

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
        setDetail(res.data.user);
      } else {
        setError(res.error || "Unable to load user details.");
      }
      setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, [userId]);

  const profile = detail?.profile;
  const prefs = profile?.partnerPreference;
  const photos: any[] = Array.isArray(profile?.photos) ? profile.photos : [];
  const unlocks: any[] = Array.isArray(detail?.profileUnlocks) ? detail.profileUnlocks : [];
  const payments: any[] = Array.isArray(detail?.packagePurchasesSubmitted)
    ? detail.packagePurchasesSubmitted
    : [];

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-stone-200 shadow-2xl">
        {/* Header */}
        <div className="kashmiri-gradient text-white px-6 py-5 flex items-center justify-between gap-4 border-b border-amber-500/30">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-amber-300">
              Admin User Directory &middot; Complete Record
            </span>
            <h3 className="font-serif text-xl sm:text-2xl font-bold text-amber-50">
              {detail ? detail.fullName : "Loading Member Details..."}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details dialog"
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-[#FAF8F5]">
          {loading ? (
            <div className="py-16 text-center text-sm font-semibold text-emerald-950">
              Loading full user record from database...
            </div>
          ) : error || !detail ? (
            <div className="p-6 rounded-2xl bg-red-50 border border-red-200 text-xs font-semibold text-red-800">
              {error || "User details unavailable."}
            </div>
          ) : (
            <>
              {/* Account Summary */}
              <div className="bg-white p-5 rounded-2xl border border-stone-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                <div>
                  <p className="text-stone-400 uppercase font-bold text-[10px]">Full Name</p>
                  <p className="font-bold text-emerald-950 text-sm mt-0.5 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-amber-600" />
                    {detail.fullName}
                  </p>
                </div>
                <div>
                  <p className="text-stone-400 uppercase font-bold text-[10px]">Email Address</p>
                  <p className="font-semibold text-emerald-950 mt-0.5 flex items-center gap-1.5 break-all">
                    <Mail className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    {detail.email}
                  </p>
                </div>
                <div>
                  <p className="text-stone-400 uppercase font-bold text-[10px]">Mobile Number</p>
                  <p className="font-semibold text-emerald-950 mt-0.5 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    {detail.phone ? `${detail.countryCode || "+91"} ${detail.phone}` : "Not provided"}
                  </p>
                </div>
                <div>
                  <p className="text-stone-400 uppercase font-bold text-[10px]">Gender &amp; Age / DOB</p>
                  <p className="font-semibold text-emerald-950 mt-0.5">
                    {detail.gender} &middot; {detail.age} yrs (
                    {new Date(detail.dateOfBirth).toLocaleDateString()})
                  </p>
                </div>
                <div>
                  <p className="text-stone-400 uppercase font-bold text-[10px]">District</p>
                  <p className="font-semibold text-emerald-950 mt-0.5 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-amber-600" />
                    {profile?.district || "Not set"}
                  </p>
                </div>
                <div>
                  <p className="text-stone-400 uppercase font-bold text-[10px]">Registration Date</p>
                  <p className="font-semibold text-emerald-950 mt-0.5">
                    {new Date(detail.createdAt).toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-stone-400 uppercase font-bold text-[10px]">Account Status</p>
                  <span className="inline-flex mt-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-900">
                    {detail.status} ({detail.role})
                  </span>
                </div>
                <div>
                  <p className="text-stone-400 uppercase font-bold text-[10px]">Verification Status</p>
                  <p className="font-semibold text-emerald-950 mt-0.5 flex items-center gap-1">
                    <Shield className="w-3.5 h-3.5 text-emerald-700" />
                    {profile?.isVerified ? "Profile Verified" : "Not Verified"} &middot;{" "}
                    {detail.isEmailVerified ? "Email Verified" : "Email Unverified"}
                  </p>
                </div>
                <div>
                  <p className="text-stone-400 uppercase font-bold text-[10px]">Profile Completion</p>
                  <p className="font-bold text-emerald-950 mt-0.5">
                    {profile?.completionPercentage ?? 0}% ({profile?.profileStatus || "No Profile"})
                  </p>
                </div>
              </div>

              {/* Education, Profession & Family */}
              {profile && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="bg-white p-5 rounded-2xl border border-stone-200 space-y-2.5">
                    <h4 className="font-serif font-bold text-sm text-emerald-950 flex items-center gap-1.5 border-b border-stone-100 pb-2">
                      <GraduationCap className="w-4 h-4 text-amber-600" />
                      Education &amp; Profession
                    </h4>
                    <div className="flex justify-between">
                      <span className="text-stone-500">Education:</span>
                      <span className="font-semibold text-emerald-950">{profile.highestEducation}</span>
                    </div>
                    {profile.institution && (
                      <div className="flex justify-between">
                        <span className="text-stone-500">Institution:</span>
                        <span className="font-semibold text-emerald-950">{profile.institution}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-stone-500">Profession:</span>
                      <span className="font-semibold text-emerald-950">{profile.profession}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">Sector:</span>
                      <span className="font-semibold text-emerald-950">{profile.employmentType}</span>
                    </div>
                    {profile.headline && (
                      <p className="text-stone-600 italic bg-stone-50 p-2.5 rounded-xl border border-stone-100">
                        &ldquo;{profile.headline}&rdquo;
                      </p>
                    )}
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-stone-200 space-y-2.5">
                    <h4 className="font-serif font-bold text-sm text-emerald-950 flex items-center gap-1.5 border-b border-stone-100 pb-2">
                      <Users className="w-4 h-4 text-amber-600" />
                      Family Background
                    </h4>
                    <div className="flex justify-between">
                      <span className="text-stone-500">Family Structure:</span>
                      <span className="font-semibold text-emerald-950">{profile.familyType}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">Father&apos;s Name:</span>
                      <span className="font-semibold text-emerald-950">
                        {profile.fathersName || "Not supplied"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">Mother&apos;s Name:</span>
                      <span className="font-semibold text-emerald-950">
                        {profile.mothersName || "Not supplied"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">Father&apos;s Occupation:</span>
                      <span className="font-semibold text-emerald-950">
                        {profile.fathersOccupation || "Not supplied"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">Mother&apos;s Occupation:</span>
                      <span className="font-semibold text-emerald-950">
                        {profile.mothersOccupation || "Not supplied"}
                      </span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-stone-500 shrink-0">Siblings:</span>
                      <span className="font-semibold text-emerald-950 text-right">
                        {profile.siblingsDetails || "Not supplied"}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Partner Preferences */}
              {prefs && (
                <div className="bg-white p-5 rounded-2xl border border-stone-200 space-y-3 text-xs">
                  <h4 className="font-serif font-bold text-sm text-emerald-950 flex items-center gap-1.5 border-b border-stone-100 pb-2">
                    <Sliders className="w-4 h-4 text-amber-600" />
                    Partner Preferences
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    <div>
                      <p className="text-stone-400 text-[10px] uppercase font-bold">Age Range</p>
                      <p className="font-semibold text-emerald-950">{prefs.minAge} – {prefs.maxAge} yrs</p>
                    </div>
                    <div>
                      <p className="text-stone-400 text-[10px] uppercase font-bold">District</p>
                      <p className="font-semibold text-emerald-950">{prefs.districts || "Any District"}</p>
                    </div>
                    <div>
                      <p className="text-stone-400 text-[10px] uppercase font-bold">Village</p>
                      <p className="font-semibold text-emerald-950">{prefs.preferredVillage || "Any Village"}</p>
                    </div>
                    <div>
                      <p className="text-stone-400 text-[10px] uppercase font-bold">Education</p>
                      <p className="font-semibold text-emerald-950">{prefs.education || "Any Education"}</p>
                    </div>
                    <div>
                      <p className="text-stone-400 text-[10px] uppercase font-bold">Profession</p>
                      <p className="font-semibold text-emerald-950">{prefs.profession || "Any"}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Uploaded Profile Photos */}
              <div className="bg-white p-5 rounded-2xl border border-stone-200 space-y-3 text-xs">
                <h4 className="font-serif font-bold text-sm text-emerald-950 flex items-center gap-1.5 border-b border-stone-100 pb-2">
                  <ImageIcon className="w-4 h-4 text-amber-600" />
                  Uploaded Profile Photos ({photos.length})
                </h4>
                {photos.length === 0 ? (
                  <p className="text-stone-500">No profile photos stored for this member.</p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {photos.map((photo, idx) => (
                      <div
                        key={photo.id}
                        className={`rounded-xl overflow-hidden border ${
                          photo.isPrimary ? "border-amber-400 ring-2 ring-amber-200" : "border-stone-200"
                        }`}
                      >
                        <div className="aspect-square bg-stone-100 relative">
                          <img
                            src={photo.url}
                            alt={`${detail.fullName} photo ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          {photo.isPrimary && (
                            <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-amber-400 text-emerald-950 text-[10px] font-bold">
                              Primary
                            </span>
                          )}
                        </div>
                        <div className="p-2 text-[10px] text-stone-500 truncate">
                          {photo.fileName || `Photo #${idx + 1}`}
                          {photo.width && photo.height ? ` (${photo.width}×${photo.height})` : ""}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Credits, Unlocked Profiles & Payment History */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="bg-white p-5 rounded-2xl border border-stone-200 space-y-3">
                  <h4 className="font-serif font-bold text-sm text-emerald-950 flex items-center gap-1.5 border-b border-stone-100 pb-2">
                    <Coins className="w-4 h-4 text-amber-600" />
                    Credits &amp; Unlocked Profiles
                  </h4>
                  <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                    <div>
                      <p className="text-[10px] uppercase font-bold text-emerald-800">Available / Purchased</p>
                      <p className="font-serif text-lg font-bold text-emerald-950">
                        {detail.profileCreditsAvailable} / {detail.profileCreditsPurchased} Credits
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-emerald-900 font-bold">
                      <Unlock className="w-3.5 h-3.5" />
                      {unlocks.length} Unlocked
                    </span>
                  </div>
                  {unlocks.length === 0 ? (
                    <p className="text-stone-500">No profiles unlocked yet.</p>
                  ) : (
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {unlocks.map((u) => (
                        <div key={u.id} className="flex justify-between items-center p-2 rounded-lg bg-stone-50 border border-stone-100">
                          <span className="font-semibold text-emerald-950">
                            {u.targetProfile?.user?.fullName || "Profile"} ({u.targetProfile?.district || "Kashmir"})
                          </span>
                          <span className="text-[10px] text-stone-400">
                            {new Date(u.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white p-5 rounded-2xl border border-stone-200 space-y-3">
                  <h4 className="font-serif font-bold text-sm text-emerald-950 flex items-center gap-1.5 border-b border-stone-100 pb-2">
                    <CreditCard className="w-4 h-4 text-amber-600" />
                    Payment History ({payments.length})
                  </h4>
                  {payments.length === 0 ? (
                    <p className="text-stone-500">No package payments submitted.</p>
                  ) : (
                    <div className="space-y-2 max-h-52 overflow-y-auto">
                      {payments.map((pay) => (
                        <div key={pay.id} className="p-2.5 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
                          <div className="flex justify-between items-center font-bold text-emerald-950">
                            <span>
                              {pay.packageName} (₹{pay.amount})
                            </span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-white border border-stone-300">
                              {PACKAGE_PURCHASE_STATUS_LABELS[pay.status as PackagePurchaseStatusValue] || pay.status}
                            </span>
                          </div>
                          <p className="text-[11px] text-stone-600">
                            {PAYMENT_METHOD_LABELS[pay.paymentMethod as PaymentMethodValue] || pay.paymentMethod} &middot; Recipient: {pay.recipientName} &middot; UTR: <span className="font-mono">{pay.transactionReference}</span>
                          </p>
                          <p className="text-[10px] text-stone-400">
                            {new Date(pay.createdAt).toLocaleString()}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-white border-t border-stone-200 flex items-center justify-between gap-3">
          {detail ? (
            <button
              type="button"
              onClick={() => onOpenEdit(detail)}
              className="px-4 py-2 rounded-xl bg-[#0F382A] hover:bg-[#164E3A] text-amber-300 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Edit className="w-3.5 h-3.5" />
              Edit This User
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
