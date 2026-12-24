"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiClient } from "@frontend/lib/api-client";
import { BRAND_NAME } from "@frontend/lib/brand";
import {
  Check,
  Crown,
  ShieldCheck,
  ArrowLeft,
  CreditCard,
  CheckCircle2,
  Sparkles,
} from "lucide-react";

interface UpgradeViewProps {
  plans: any[];
  selectedPlanSlug: string | null;
  currentSubscription: any | null;
  recentPayments: any[];
}

export function UpgradeView({
  plans,
  selectedPlanSlug,
  currentSubscription,
  recentPayments,
}: UpgradeViewProps) {
  const router = useRouter();
  const initialSlug =
    plans.find((p) => p.slug === selectedPlanSlug)?.slug ||
    currentSubscription?.plan?.slug ||
    plans.find((p) => p.price > 0)?.slug ||
    plans[0]?.slug ||
    "";

  const [selectedSlug, setSelectedSlug] = useState(initialSlug);
  const [processing, setProcessing] = useState(false);

  const selectedPlan = plans.find((p) => p.slug === selectedSlug) || plans[0];

  const handleActivatePlan = async () => {
    if (!selectedPlan) return;
    setProcessing(true);
    try {
      const res = await apiClient.post("/api/subscriptions/upgrade", {
        planSlug: selectedPlan.slug,
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="py-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 kv-animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-950 hover:text-amber-700 transition-colors mb-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Link>
          <h1 className="font-serif text-3xl font-bold text-emerald-950">
            Membership &amp; Curation Plans
          </h1>
          <p className="text-xs sm:text-sm text-stone-600 mt-1">
            Activate or switch your {BRAND_NAME} tier seamlessly.
          </p>
        </div>

        {currentSubscription && (
          <div className="bg-emerald-950 text-amber-100 px-5 py-3.5 rounded-2xl border border-amber-400/40 shadow-md">
            <p className="text-[10px] font-bold uppercase tracking-widest text-amber-300">
              Current Active Plan
            </p>
            <p className="font-serif font-bold text-base">
              {currentSubscription.plan?.name}
            </p>
            <p className="text-[11px] text-stone-300">
              Valid until {new Date(currentSubscription.endDate).toLocaleDateString()}
            </p>
          </div>
        )}
      </div>

      {/* Plan Selection Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map((plan) => {
          const isSelected = plan.slug === selectedSlug;
          const features: string[] = (() => {
            try {
              return JSON.parse(plan.featuresJson || "[]");
            } catch {
              return [];
            }
          })();

          return (
            <button
              key={plan.id}
              type="button"
              onClick={() => setSelectedSlug(plan.slug)}
              className={`text-left p-7 rounded-3xl transition-all flex flex-col justify-between kv-card-royal ${
                isSelected
                  ? "kashmiri-gradient text-white ring-2 ring-amber-400 shadow-2xl"
                  : "bg-white text-stone-800 border border-stone-200 hover:border-amber-400"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                      isSelected
                        ? "bg-amber-400 text-emerald-950"
                        : "bg-stone-100 text-stone-600"
                    }`}
                  >
                    {plan.durationMonths} Months
                  </span>
                  {isSelected && <Crown className="w-5 h-5 text-amber-400" />}
                </div>

                <h3
                  className={`font-serif text-2xl font-bold mt-4 ${
                    isSelected ? "text-amber-100" : "text-emerald-950"
                  }`}
                >
                  {plan.name}
                </h3>

                <p className="text-3xl font-extrabold mt-3">
                  {plan.price === 0 ? "Free" : `₹${plan.price.toLocaleString("en-IN")}`}
                </p>

                <ul className="mt-6 space-y-2.5 text-xs">
                  {features.map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <Check
                        className={`w-4 h-4 flex-shrink-0 ${
                          isSelected ? "text-amber-400" : "text-emerald-700"
                        }`}
                      />
                      <span className={isSelected ? "text-stone-200" : "text-stone-600"}>
                        {feat}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 pt-4 border-t border-stone-200/20 text-xs font-bold">
                {isSelected ? (
                  <span className="inline-flex items-center gap-1.5 text-amber-300">
                    <CheckCircle2 className="w-4 h-4" /> Selected Tier
                  </span>
                ) : (
                  <span className="text-emerald-900">Click to select</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Confirmation Panel */}
      {selectedPlan && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl kashmiri-border shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-700">
              <Sparkles className="w-4 h-4" />
              Selected Membership Summary
            </div>
            <h3 className="font-serif text-2xl font-bold text-emerald-950">
              {selectedPlan.name} —{" "}
              {selectedPlan.price === 0
                ? "Free Tier"
                : `₹${selectedPlan.price.toLocaleString("en-IN")}`}
            </h3>
            <p className="text-xs text-stone-600 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              Instant activation in development preview mode • Duration: {selectedPlan.durationMonths} months
            </p>
          </div>

          <button
            type="button"
            disabled={processing}
            onClick={handleActivatePlan}
            className="px-7 py-3.5 rounded-xl font-bold text-sm text-emerald-950 kashmiri-gold-gradient hover:brightness-105 shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <CreditCard className="w-4 h-4" />
            {processing
              ? "Activating Membership..."
              : `Activate ${selectedPlan.name}`}
          </button>
        </div>
      )}

      {/* Recent Transactions */}
      {recentPayments.length > 0 && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-stone-200 shadow-xs space-y-4">
          <h3 className="font-serif font-bold text-lg text-emerald-950">
            Recent Membership Activity
          </h3>
          <div className="space-y-2.5">
            {recentPayments.map((payment) => (
              <div
                key={payment.id}
                className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#FAF7F0] border border-stone-200 text-xs"
              >
                <div>
                  <p className="font-bold text-emerald-950">
                    {payment.plan?.name || "Membership"}
                  </p>
                  <p className="text-[11px] text-stone-500">
                    Ref: {payment.transactionId || payment.id} •{" "}
                    {new Date(payment.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-emerald-950">
                    {payment.amount === 0
                      ? "Free"
                      : `₹${payment.amount.toLocaleString("en-IN")}`}
                  </p>
                  <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                    {payment.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
