"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { apiClient } from "@frontend/lib/api-client";
import { BRAND_NAME } from "@frontend/lib/brand";
import { BrandLogo } from "@frontend/components/ui/BrandLogo";
import { Lock, Mail, ArrowRight, AlertCircle, Clock, CheckCircle } from "lucide-react";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const registered = searchParams.get("registered");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await apiClient.post<{ user: { role: string } }>("/api/auth/login", {
        email,
        password,
      });

      if (!res.ok || !res.data) {
        setError(res.error || "Failed to log in.");
        return;
      }

      const role = res.data.user.role;
      if (role === "ADMIN" || role === "SUPER_ADMIN" || role === "MODERATOR") {
        router.push("/admin");
      } else {
        router.push("/dashboard");
      }
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  const fillDemoAccount = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError("");
  };

  const isPendingApproval = error.toLowerCase().includes("awaiting administrator verification");

  return (
    <div className="min-h-[82vh] kv-parchment-tint flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-7 bg-white p-8 sm:p-10 rounded-3xl kashmiri-border shadow-2xl kv-animate-fade-up">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <BrandLogo size="md" />
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-emerald-950 mt-4">
            Welcome Back
          </h2>
          <p className="text-xs sm:text-sm text-stone-500">
            Sign in to your admin-verified Kashmiri matrimonial account
          </p>
        </div>

        {registered && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-emerald-800 text-xs font-medium">
            <CheckCircle className="w-4 h-4 flex-shrink-0" />
            <span>Account created successfully! Please sign in once verified.</span>
          </div>
        )}

        {error && (
          <div
            className={`p-3.5 rounded-xl flex items-start gap-2.5 text-xs font-medium border ${
              isPendingApproval
                ? "bg-amber-50 border-amber-300 text-amber-950"
                : "bg-red-50 border-red-200 text-red-800"
            }`}
          >
            {isPendingApproval ? (
              <Clock className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            )}
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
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

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider">
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-xs text-amber-700 hover:text-emerald-900 font-medium"
              >
                Forgot Password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-3 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 focus:bg-white outline-hidden"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 px-4 rounded-xl font-bold text-white bg-[#0F382A] hover:bg-[#164E3A] disabled:opacity-70 transition-all flex items-center justify-center gap-2 shadow-md"
          >
            {loading ? "Signing In..." : `Sign In to ${BRAND_NAME}`}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Demo Accounts Quick-Fill Panel */}
        <div className="pt-4 border-t border-stone-200">
          <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-2">
            Quick Demo Logins (Seed Accounts):
          </p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => fillDemoAccount("admin@mahrazmahren.com", "AdminPassword123!")}
              className="p-2 text-left rounded-lg bg-amber-50 border border-amber-200 hover:bg-amber-100 transition-colors"
            >
              <p className="font-bold text-amber-900">Super Admin</p>
              <p className="text-[10px] text-stone-600 truncate">admin@mahrazmahren.com</p>
            </button>
            <button
              type="button"
              onClick={() => fillDemoAccount("irfan.bhat@example.com", "Kashmir2026!")}
              className="p-2 text-left rounded-lg bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 transition-colors"
            >
              <p className="font-bold text-emerald-950">Dr. Irfan (Groom)</p>
              <p className="text-[10px] text-stone-600 truncate">irfan.bhat@example.com</p>
            </button>
            <button
              type="button"
              onClick={() => fillDemoAccount("mehreen.shah@example.com", "Kashmir2026!")}
              className="p-2 text-left rounded-lg bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 transition-colors"
            >
              <p className="font-bold text-emerald-950">Er. Mehreen (Bride)</p>
              <p className="text-[10px] text-stone-600 truncate">mehreen.shah@example.com</p>
            </button>
            <button
              type="button"
              onClick={() => fillDemoAccount("moderator@mahrazmahren.com", "AdminPassword123!")}
              className="p-2 text-left rounded-lg bg-stone-100 border border-stone-300 hover:bg-stone-200 transition-colors"
            >
              <p className="font-bold text-stone-900">Moderator Desk</p>
              <p className="text-[10px] text-stone-600 truncate">moderator@mahrazmahren.com</p>
            </button>
          </div>
        </div>

        <div className="text-center pt-2">
          <p className="text-xs text-stone-600">
            Don&apos;t have an account yet?{" "}
            <Link href="/register" className="font-bold text-emerald-900 hover:text-amber-700 underline underline-offset-4">
              Create a Profile
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="py-24 text-center text-sm font-medium">Loading sign-in desk...</div>}>
      <LoginForm />
    </Suspense>
  );
}
