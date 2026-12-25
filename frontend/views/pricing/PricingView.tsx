import Link from "next/link";
import { Check, Info } from "lucide-react";

export function PricingView({ isSignedIn, plans }: { isSignedIn: boolean; plans: any[] }) {
  return (
    <div className="py-16 space-y-16 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="text-center space-y-4">
        <span className="text-xs font-bold uppercase tracking-widest text-amber-700 bg-amber-100 px-3.5 py-1 rounded-full">
          Transparent & Honorable
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl font-bold text-emerald-950">
          Membership Plans
        </h1>
        <p className="text-stone-600 max-w-2xl mx-auto text-base">
          Choose a membership level that suits your family’s requirements. All plans honor strict verification and privacy standards.
        </p>
      </div>

      {/* Plan Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
        {plans.map((plan) => {
          let features: string[] = [];
          try {
            features = JSON.parse(plan.featuresJson);
          } catch {
            features = ["Verified Kashmiri Profile", "Browse Matches"];
          }

          const isPopular = plan.slug === "kashmir-emerald";

          return (
            <div
              key={plan.id}
              className={`rounded-3xl p-8 flex flex-col justify-between transition-all duration-300 relative ${
                isPopular
                  ? "bg-[#0F382A] text-white shadow-2xl border-2 border-amber-400 transform md:-translate-y-2"
                  : "bg-white text-stone-900 border border-stone-200 shadow-sm hover:shadow-lg"
              }`}
            >
              {isPopular && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-amber-400 text-emerald-950 text-xs font-bold uppercase tracking-wider py-1 px-4 rounded-full shadow-md">
                  Most Recommended
                </div>
              )}

              <div>
                <h3
                  className={`font-serif text-2xl font-bold ${
                    isPopular ? "text-amber-100" : "text-emerald-950"
                  }`}
                >
                  {plan.name}
                </h3>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="text-3xl sm:text-4xl font-extrabold">
                    {plan.price === 0 ? "Free" : `₹${plan.price.toLocaleString("en-IN")}`}
                  </span>
                  <span
                    className={`text-xs ${
                      isPopular ? "text-stone-300" : "text-stone-500"
                    }`}
                  >
                    / {plan.durationMonths} Months
                  </span>
                </div>

                <ul className="mt-8 space-y-3.5 text-sm">
                  {features.map((f, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <Check
                        className={`w-4 h-4 flex-shrink-0 mt-0.5 ${
                          isPopular ? "text-amber-400" : "text-emerald-700"
                        }`}
                      />
                      <span className={isPopular ? "text-stone-200" : "text-stone-700"}>
                        {f}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-10 pt-6 border-t border-stone-200/20">
                {isSignedIn ? (
                  <Link
                    href={`/dashboard/upgrade?plan=${plan.slug}`}
                    className={`w-full py-3.5 px-4 rounded-xl font-bold text-center block transition-colors ${
                      isPopular
                        ? "bg-amber-400 hover:bg-amber-300 text-emerald-950 shadow-md"
                        : "bg-stone-100 hover:bg-emerald-900 hover:text-white text-emerald-950"
                    }`}
                  >
                    {plan.price === 0 ? "Active Free Plan" : "Select & Upgrade"}
                  </Link>
                ) : (
                  <Link
                    href={`/register?plan=${plan.slug}`}
                    className={`w-full py-3.5 px-4 rounded-xl font-bold text-center block transition-colors ${
                      isPopular
                        ? "bg-amber-400 hover:bg-amber-300 text-emerald-950 shadow-md"
                        : "bg-stone-100 hover:bg-emerald-900 hover:text-white text-emerald-950"
                    }`}
                  >
                    {plan.price === 0 ? "Register for Free" : "Get Started"}
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Payment Gateway Configuration Notice */}
      <div className="bg-amber-50 border border-amber-200/80 rounded-2xl p-6 text-amber-900 flex items-start gap-4 text-xs sm:text-sm">
        <Info className="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold">Payment Gateway Integration Note</p>
          <p className="text-stone-700 leading-relaxed">
            In development mode, instant membership upgrade testing is supported. Live production online payments require configuring official Razorpay / Stripe merchant keys in your environment variables. Free membership remains fully functional unconditionally.
          </p>
        </div>
      </div>
    </div>
  );
}
