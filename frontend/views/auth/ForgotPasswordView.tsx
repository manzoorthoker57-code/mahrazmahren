"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { apiClient } from "@frontend/lib/api-client";
import { BrandLogo } from "@frontend/components/ui/BrandLogo";
import { Mail, ArrowRight, CheckCircle2, AlertCircle } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const [debugUrl, setDebugUrl] = useState<string | null>(null);
  const submitLockRef = useRef(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current) return;
    submitLockRef.current = true;
    setStatus("loading");
    setMessage("");

    try {
      const res = await apiClient.post<{ message?: string; debugUrl?: string }>(
        "/api/auth/forgot-password",
        { email }
      );

      if (!res.ok) {
        setStatus("error");
        setMessage(res.error || "Failed to process request.");
        return;
      }

      setStatus("success");
      setMessage(res.data?.message || res.message || "");
      if (res.data?.debugUrl) {
        setDebugUrl(res.data.debugUrl);
      }
    } finally {
      submitLockRef.current = false;
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8 bg-white p-8 sm:p-10 rounded-3xl border border-stone-200 shadow-xl">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <BrandLogo size="md" />
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-emerald-950 mt-4">
            Reset Password
          </h2>
          <p className="text-xs sm:text-sm text-stone-500">
            Enter your account email to receive a secure recovery link
          </p>
        </div>

        {status === "success" ? (
          <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-2xl text-center space-y-4">
            <CheckCircle2 className="w-10 h-10 text-emerald-800 mx-auto" />
            <p className="text-sm font-medium text-emerald-950">{message}</p>
            {debugUrl && (
              <div className="p-3 bg-white rounded-xl border border-emerald-300 text-xs text-stone-700 space-y-2">
                <p className="font-bold text-emerald-900">Development Mode Recovery Link:</p>
                <Link
                  href={debugUrl}
                  className="text-amber-800 hover:text-emerald-900 font-semibold underline block break-all"
                >
                  Click Here to Set New Password
                </Link>
              </div>
            )}
            <Link
              href="/login"
              className="inline-block mt-2 text-xs font-bold text-emerald-900 hover:text-amber-700 underline"
            >
              Back to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {status === "error" && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-red-800 text-xs font-medium">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{message}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full pl-10 pr-3 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 focus:bg-white outline-hidden"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={status === "loading"}
              className="w-full py-3.5 px-4 rounded-xl font-bold text-white bg-[#0F382A] hover:bg-[#164E3A] disabled:opacity-70 transition-all flex items-center justify-center gap-2 shadow-md"
            >
              {status === "loading" ? "Dispatching Link..." : "Send Reset Link"}
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="text-center pt-2">
              <Link
                href="/login"
                className="text-xs font-semibold text-stone-600 hover:text-emerald-900"
              >
                ← Back to Sign In
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
