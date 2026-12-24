"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiClient } from "@frontend/lib/api-client";
import { toast } from "@frontend/lib/toast-bus";
import { BRAND_NAME } from "@frontend/lib/brand";
import { BrandLogo } from "@frontend/components/ui/BrandLogo";
import {
  Lock,
  Mail,
  User,
  Phone,
  Calendar,
  Globe,
  ShieldCheck,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Users,
} from "lucide-react";

interface RegisterResponseData {
  success?: boolean;
  pendingApproval?: boolean;
  message?: string;
  user?: {
    id: string;
    email: string;
    fullName: string;
    role: string;
    status?: string;
  };
}

export default function RegisterView() {
  const router = useRouter();

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    countryCode: "+91",
    password: "",
    confirmPassword: "",
    dateOfBirth: "1998-05-15",
    gender: "FEMALE",
    currentCountry: "India",
    profileCreatedBy: "SELF",
    termsAccepted: true,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submittedRequest, setSubmittedRequest] = useState<{
    fullName: string;
    email: string;
    message: string;
  } | null>(null);

  const calculateClientAge = (dobString: string) => {
    if (!dobString) return 0;
    const dob = new Date(dobString);
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const m = today.getMonth() - dob.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
      age--;
    }
    return age;
  };

  const currentAge = calculateClientAge(formData.dateOfBirth);

  const passwordChecks = [
    { label: "8+ characters", ok: formData.password.length >= 8 },
    { label: "Uppercase", ok: /[A-Z]/.test(formData.password) },
    { label: "Lowercase & Number", ok: /[a-z]/.test(formData.password) && /\d/.test(formData.password) },
    { label: "Symbol", ok: /[^A-Za-z0-9]/.test(formData.password) },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (currentAge < 18) {
      const msg = "You must be at least 18 years old to register.";
      setError(msg);
      toast.error(msg);
      setLoading(false);
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      const msg = "Passwords do not match.";
      setError(msg);
      toast.error(msg);
      setLoading(false);
      return;
    }

    try {
      const res = await apiClient.post<RegisterResponseData>("/api/auth/register", formData);
      if (!res.ok) {
        setError(res.error || "Failed to register.");
        return;
      }

      if (res.data?.pendingApproval) {
        setSubmittedRequest({
          fullName: res.data.user?.fullName || formData.fullName,
          email: res.data.user?.email || formData.email,
          message:
            res.data.message ||
            `Registration submitted for admin verification at ${BRAND_NAME}.`,
        });
        return;
      }

      router.push("/dashboard/profile/wizard");
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  if (submittedRequest) {
    return (
      <div className="min-h-[85vh] kv-parchment-tint flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="w-full max-w-xl bg-white p-8 sm:p-10 rounded-3xl kashmiri-border shadow-2xl space-y-6 text-center kv-animate-scale">
          <div className="w-16 h-16 mx-auto rounded-2xl kashmiri-gradient text-amber-300 flex items-center justify-center shadow-lg border border-amber-400/40">
            <Clock className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-amber-800 bg-amber-100 px-3 py-1 rounded-full border border-amber-300/60">
              <ShieldCheck className="w-3.5 h-3.5" />
              Awaiting Admin Approval
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-emerald-950">
              JazakAllah Khair, {submittedRequest.fullName}
            </h2>
            <p className="text-sm text-stone-600 leading-relaxed max-w-md mx-auto">
              {submittedRequest.message}
            </p>
          </div>

          <div className="bg-[#FAF7F0] p-5 rounded-2xl border border-amber-300/40 text-left space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
              Verification Progress • {submittedRequest.email}
            </p>
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center gap-2.5 text-emerald-900 font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 flex-shrink-0" />
                <span>1. Confidential application &amp; profile shell received</span>
              </div>
              <div className="flex items-center gap-2.5 text-amber-900 font-semibold">
                <Clock className="w-4 h-4 text-amber-600 flex-shrink-0" />
                <span>2. Administrator verification &amp; safety approval in queue</span>
              </div>
              <div className="flex items-center gap-2.5 text-stone-500">
                <ShieldCheck className="w-4 h-4 text-stone-400 flex-shrink-0" />
                <span>3. Account activated for discovery, matches &amp; private messaging</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              href="/login"
              className="flex-1 py-3 px-5 rounded-xl font-bold text-sm text-amber-50 bg-[#0A2A1E] hover:bg-[#144634] transition-colors flex items-center justify-center gap-2"
            >
              Go to Sign In
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/"
              className="flex-1 py-3 px-5 rounded-xl font-bold text-sm text-emerald-950 bg-stone-100 hover:bg-stone-200 transition-colors"
            >
              Return Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[85vh] kv-parchment-tint flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-2xl space-y-6 bg-white p-8 sm:p-10 rounded-3xl kashmiri-border shadow-2xl kv-animate-fade-up">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <BrandLogo size="md" />
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-emerald-950 mt-4">
            Apply for Membership
          </h2>
          <p className="text-xs sm:text-sm text-stone-500">
            Confidential registration with administrator verification for genuine Kashmiri alliances
          </p>
        </div>

        <div className="p-3.5 bg-[#FAF7F0] border border-amber-300/60 rounded-2xl flex items-start gap-3 text-xs text-emerald-950">
          <ShieldCheck className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
          <span>
            To protect family dignity and prevent fake accounts, all new signups undergo quick verification
            and approval by a {BRAND_NAME} administrator before sign-in is enabled.
          </span>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-red-800 text-xs font-medium">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                Full Name *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  required
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  placeholder="e.g. Farooq Ahmad Mir"
                  className="w-full pl-10 pr-3 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 focus:bg-white outline-hidden"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                Creating Profile For *
              </label>
              <div className="relative">
                <Users className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
                <select
                  value={formData.profileCreatedBy}
                  onChange={(e) => setFormData({ ...formData, profileCreatedBy: e.target.value })}
                  className="w-full pl-10 pr-3 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 focus:bg-white outline-hidden"
                >
                  <option value="SELF">Myself</option>
                  <option value="PARENT">Son / Daughter (Parent)</option>
                  <option value="SIBLING">Brother / Sister</option>
                  <option value="GUARDIAN">Guardian / Elder</option>
                  <option value="RELATIVE">Close Relative</option>
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                Email Address *
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="name@example.com"
                  className="w-full pl-10 pr-3 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 focus:bg-white outline-hidden"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                Mobile Number *
              </label>
              <div className="flex gap-2">
                <select
                  value={formData.countryCode}
                  onChange={(e) => setFormData({ ...formData, countryCode: e.target.value })}
                  className="w-24 py-2.5 px-2 bg-stone-50 border border-stone-300 rounded-xl text-xs font-medium outline-hidden"
                >
                  <option value="+91">+91 (IN)</option>
                  <option value="+971">+971 (AE)</option>
                  <option value="+44">+44 (UK)</option>
                  <option value="+1">+1 (US)</option>
                  <option value="+966">+966 (SA)</option>
                </select>
                <div className="relative flex-1">
                  <Phone className="w-4 h-4 text-stone-400 absolute left-3 top-3.5" />
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="94190XXXXX"
                    className="w-full pl-9 pr-3 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 focus:bg-white outline-hidden"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                Gender *
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl border border-stone-300 cursor-pointer text-xs font-medium hover:border-emerald-700 has-checked:border-emerald-800 has-checked:bg-emerald-50">
                  <input
                    type="radio"
                    name="gender"
                    value="FEMALE"
                    checked={formData.gender === "FEMALE"}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    className="accent-emerald-800"
                  />
                  Female (Bride)
                </label>
                <label className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl border border-stone-300 cursor-pointer text-xs font-medium hover:border-emerald-700 has-checked:border-emerald-800 has-checked:bg-emerald-50">
                  <input
                    type="radio"
                    name="gender"
                    value="MALE"
                    checked={formData.gender === "MALE"}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    className="accent-emerald-800"
                  />
                  Male (Groom)
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                Date of Birth * (Age: {currentAge} yrs)
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
                <input
                  type="date"
                  required
                  value={formData.dateOfBirth}
                  onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                  className="w-full pl-10 pr-3 py-2 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 focus:bg-white outline-hidden"
                />
              </div>
              {currentAge < 18 && (
                <p className="text-[11px] text-red-600 mt-1">Must be at least 18 years old.</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                Password *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  minLength={8}
                  maxLength={72}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 focus:bg-white outline-hidden"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                Confirm Password *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  minLength={8}
                  maxLength={72}
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 focus:bg-white outline-hidden"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {passwordChecks.map((check) => (
              <span
                key={check.label}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                  check.ok
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                    : "bg-stone-100 text-stone-500 border border-stone-200"
                }`}
              >
                <CheckCircle2 className="w-3 h-3" />
                {check.label}
              </span>
            ))}
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
              Current Country of Residence
            </label>
            <div className="relative">
              <Globe className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
              <select
                value={formData.currentCountry}
                onChange={(e) => setFormData({ ...formData, currentCountry: e.target.value })}
                className="w-full pl-10 pr-3 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 focus:bg-white outline-hidden"
              >
                <option value="India">India (Jammu &amp; Kashmir / Other States)</option>
                <option value="United Arab Emirates">United Arab Emirates (UAE / Dubai)</option>
                <option value="Saudi Arabia">Saudi Arabia</option>
                <option value="United Kingdom">United Kingdom</option>
                <option value="United States">United States</option>
                <option value="Canada">Canada</option>
                <option value="Other">Other Country</option>
              </select>
            </div>
          </div>

          <div className="pt-2">
            <label className="flex items-start gap-2.5 cursor-pointer text-xs text-stone-600">
              <input
                type="checkbox"
                required
                checked={formData.termsAccepted}
                onChange={(e) => setFormData({ ...formData, termsAccepted: e.target.checked })}
                className="mt-0.5 accent-emerald-800 rounded"
              />
              <span>
                I am at least 18 years of age and agree to the{" "}
                <Link href="/terms" target="_blank" className="font-semibold text-emerald-900 underline">
                  Terms of Service
                </Link>
                ,{" "}
                <Link href="/privacy" target="_blank" className="font-semibold text-emerald-900 underline">
                  Privacy Policy
                </Link>
                , and{" "}
                <Link
                  href="/community-guidelines"
                  target="_blank"
                  className="font-semibold text-emerald-900 underline"
                >
                  Community Guidelines
                </Link>
                .
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading || currentAge < 18}
            className="w-full py-3.5 px-4 rounded-xl font-bold text-amber-50 bg-[#0A2A1E] hover:bg-[#144634] disabled:opacity-60 transition-all shadow-lg flex items-center justify-center gap-2"
          >
            {loading ? "Submitting Application..." : "Submit Application for Verification"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="text-center pt-2">
          <p className="text-xs text-stone-600">
            Already verified &amp; registered?{" "}
            <Link
              href="/login"
              className="font-bold text-emerald-900 hover:text-amber-700 underline underline-offset-4"
            >
              Sign In to Your Account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
