import Link from "next/link";
import { BRAND_NAME } from "@frontend/lib/brand";
import { UserCheck, Search, HeartHandshake, MessageSquare, Shield, Check } from "lucide-react";

export function HowItWorksView() {
  const steps = [
    {
      num: "01",
      title: "Register & Profile Creation",
      desc: "Complete our thorough multi-step profile builder. Provide your personal details, Kashmiri district background, education, profession, family roots, and precise partner preferences. Upload verified photographs with flexible privacy options.",
      icon: UserCheck,
    },
    {
      num: "02",
      title: "Verification & Quality Moderation",
      desc: "Our moderation team validates profile authenticity. Once approved, your profile receives the verified Kashmir badge and enters our secure matchmaking engine.",
      icon: Shield,
    },
    {
      num: "03",
      title: "Discover Compatible Kashmiri Matches",
      desc: "Use advanced filters to explore candidates based on age, district (Srinagar, Baramulla, Anantnag, etc.), educational degrees, and lifestyle harmony. Review transparent compatibility breakdowns.",
      icon: Search,
    },
    {
      num: "04",
      title: "Express Respectful Interest",
      desc: "Send a formal interest request. The candidate and their family review your profile in their own time, upholding privacy and mutual dignity.",
      icon: HeartHandshake,
    },
    {
      num: "05",
      title: "Mutual Acceptance & Communication",
      desc: "When both sides express mutual consent, a Match is established! Messaging channels unlock, and contact details can be shared for family-to-family discussions.",
      icon: MessageSquare,
    },
  ];

  return (
    <div className="py-16 space-y-16 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="text-center space-y-4">
        <span className="text-xs font-bold uppercase tracking-widest text-emerald-900 bg-emerald-100 px-3.5 py-1 rounded-full">
          Simple, Dignified & Transparent
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl font-bold text-emerald-950">
          How {BRAND_NAME} Works
        </h1>
        <p className="text-stone-600 max-w-2xl mx-auto text-base">
          A respectful matrimonial journey designed around Kashmiri values and modern privacy safeguards.
        </p>
      </div>

      <div className="space-y-6">
        {steps.map((s) => {
          const Icon = s.icon;
          return (
            <div
              key={s.num}
              className="bg-white p-8 rounded-2xl border border-stone-200 shadow-xs flex flex-col md:flex-row items-start gap-6 hover:border-amber-400 transition-colors"
            >
              <div className="flex-shrink-0 w-16 h-16 rounded-2xl bg-[#0F382A] text-amber-300 flex items-center justify-center font-serif text-2xl font-bold">
                {s.num}
              </div>
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-2">
                  <Icon className="w-5 h-5 text-amber-600" />
                  <h3 className="font-serif text-xl font-bold text-emerald-950">
                    {s.title}
                  </h3>
                </div>
                <p className="text-stone-600 text-sm leading-relaxed">{s.desc}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-[#FAF8F5] p-8 rounded-3xl border-2 border-dashed border-amber-600/40 text-center space-y-4">
        <h3 className="font-serif text-2xl font-bold text-emerald-950">Ready to Take the Next Step?</h3>
        <p className="text-stone-600 text-sm max-w-xl mx-auto">
          Begin your search today. Registration takes less than 5 minutes and profiles are kept confidential.
        </p>
        <Link
          href="/register"
          className="inline-block py-3 px-8 rounded-xl font-bold text-white bg-[#0F382A] hover:bg-[#164E3A] shadow-md transition-all"
        >
          Create Free Profile Now
        </Link>
      </div>
    </div>
  );
}
