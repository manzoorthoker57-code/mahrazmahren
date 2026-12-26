import Link from "next/link";
import { BRAND_NAME, BRAND_TAGLINE } from "@frontend/lib/brand";
import { getDefaultProfilePlaceholder } from "@frontend/lib/constants";
import {
  Sparkles,
  ShieldCheck,
  Lock,
  Search,
  CheckCircle2,
  Users,
  MapPin,
  ChevronRight,
  Award,
  Clock,
  HeartHandshake,
  Crown,
} from "lucide-react";

export function HomeView({
  featuredProfiles,
}: {
  featuredProfiles: Array<{
    id: string;
    userId: string;
    district: string;
    primaryPhotoUrl?: string | null;
    photoLocked?: boolean;
    user: { id: string; fullName: string; gender?: string | null };
  }>;
}) {
  return (
    <div className="space-y-24 pb-20 kv-parchment-tint">
      {/* ROYAL KASHMIR EDITORIAL HERO */}
      <section className="relative overflow-hidden kashmiri-gradient kv-khatamband-bg text-white pt-14 pb-20 lg:pt-24 lg:pb-28 border-b border-amber-500/30">
        {/* Ambient Saffron & Emerald Glow Orbs */}
        <div className="absolute -top-28 -right-24 w-96 h-96 rounded-full bg-amber-400/15 blur-3xl pointer-events-none kv-animate-float" />
        <div className="absolute -bottom-32 -left-24 w-96 h-96 rounded-full bg-emerald-400/15 blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Editorial Narrative */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left kv-animate-fade-up">
              <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full kv-glass-emerald text-amber-200 text-xs sm:text-sm font-medium tracking-wide shadow-md">
                <Crown className="w-4 h-4 text-amber-400" />
                <span>{BRAND_TAGLINE} • Admin-Verified Rishtas</span>
              </div>

              <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-amber-50 leading-[1.12]">
                Dignified Kashmiri Alliances,{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-400 to-amber-100 kv-zari-shimmer">
                  Verified by Trust
                </span>
              </h1>

              <p className="text-stone-200/90 text-base sm:text-lg max-w-2xl leading-relaxed mx-auto lg:mx-0">
                {BRAND_NAME} unites centuries of Kashmiri heritage with human-verified safety. Every new
                account is individually reviewed and approved by our Srinagar moderation desk before joining
                the private community.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-3">
                <Link
                  href="/register"
                  className="group w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-2xl text-base font-bold text-emerald-950 kashmiri-gold-gradient hover:brightness-105 shadow-xl shadow-black/25 transition-all duration-300 hover:-translate-y-0.5"
                >
                  <Sparkles className="w-5 h-5 text-emerald-950 transition-transform group-hover:rotate-12" />
                  Register for Free
                  <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </Link>

                <Link
                  href="/discover"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-4 rounded-2xl text-base font-semibold text-amber-100 bg-white/10 hover:bg-white/18 border border-amber-400/35 transition-all duration-300 backdrop-blur-sm"
                >
                  Find Your Matches
                  <Search className="w-4 h-4 text-amber-300" />
                </Link>
              </div>

              {/* Four-pillar Sanctuary Bar */}
              <div className="pt-7 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-amber-400/20 text-stone-200 text-xs sm:text-sm">
                <div className="flex items-center justify-center lg:justify-start gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-amber-400 flex-shrink-0" />
                  <span>Admin-Approved Signups</span>
                </div>
                <div className="flex items-center justify-center lg:justify-start gap-2.5">
                  <Lock className="w-5 h-5 text-amber-400 flex-shrink-0" />
                  <span>Zero Public Contact Leaks</span>
                </div>
                <div className="flex items-center justify-center lg:justify-start gap-2.5">
                  <Users className="w-5 h-5 text-amber-400 flex-shrink-0" />
                  <span>Parent &amp; Elder Friendly</span>
                </div>
              </div>
            </div>

            {/* Right Parchment Folio Quick Match Finder */}
            <div className="lg:col-span-5 kv-animate-fade-up kv-stagger-2">
              <div className="bg-[#FAF7F0] text-stone-900 p-6 sm:p-8 rounded-3xl shadow-2xl border-2 border-amber-400/50 relative overflow-hidden">
                <div className="kv-ornamental-rule absolute top-0 inset-x-0" />
                <div className="flex items-center justify-between pb-5 border-b border-stone-200/90">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-amber-700">
                      Curated Discovery
                    </span>
                    <h3 className="font-serif text-xl sm:text-2xl font-bold text-emerald-950">
                      Quick Match Finder
                    </h3>
                  </div>
                  <span className="p-2.5 bg-amber-100 border border-amber-300/60 rounded-2xl text-amber-800 shadow-xs">
                    <Search className="w-5 h-5" />
                  </span>
                </div>

                <form action="/discover" method="GET" className="mt-6 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                      Looking For
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      <label className="flex items-center justify-center gap-2 p-3 rounded-xl border border-stone-300 cursor-pointer hover:border-emerald-700 has-checked:border-emerald-900 has-checked:bg-emerald-50 has-checked:text-emerald-950 text-sm font-semibold transition-all">
                        <input
                          type="radio"
                          name="gender"
                          value="FEMALE"
                          defaultChecked
                          className="accent-emerald-900"
                        />
                        Kashmiri Bride
                      </label>
                      <label className="flex items-center justify-center gap-2 p-3 rounded-xl border border-stone-300 cursor-pointer hover:border-emerald-700 has-checked:border-emerald-900 has-checked:bg-emerald-50 has-checked:text-emerald-950 text-sm font-semibold transition-all">
                        <input
                          type="radio"
                          name="gender"
                          value="MALE"
                          className="accent-emerald-900"
                        />
                        Kashmiri Groom
                      </label>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                        Age From
                      </label>
                      <select
                        name="minAge"
                        defaultValue="22"
                        className="w-full p-2.5 bg-white border border-stone-300 rounded-xl text-sm font-medium focus:ring-2 focus:ring-emerald-800 outline-hidden transition-shadow"
                      >
                        {[20, 22, 24, 26, 28, 30, 32, 35].map((a) => (
                          <option key={a} value={a}>
                            {a} yrs
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                        Age To
                      </label>
                      <select
                        name="maxAge"
                        defaultValue="34"
                        className="w-full p-2.5 bg-white border border-stone-300 rounded-xl text-sm font-medium focus:ring-2 focus:ring-emerald-800 outline-hidden transition-shadow"
                      >
                        {[24, 26, 28, 30, 32, 35, 40, 45].map((a) => (
                          <option key={a} value={a}>
                            {a} yrs
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                      District / Region
                    </label>
                    <select
                      name="district"
                      className="w-full p-2.5 bg-white border border-stone-300 rounded-xl text-sm font-medium focus:ring-2 focus:ring-emerald-800 outline-hidden transition-shadow"
                    >
                      <option value="">All Districts in Kashmir &amp; Beyond</option>
                      <option value="Srinagar">Srinagar</option>
                      <option value="Baramulla">Baramulla</option>
                      <option value="Anantnag">Anantnag</option>
                      <option value="Budgam">Budgam</option>
                      <option value="Pulwama">Pulwama</option>
                      <option value="Kupwara">Kupwara</option>
                      <option value="Ganderbal">Ganderbal</option>
                      <option value="Other">Other (Jammu / Delhi / Abroad)</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="w-full mt-2 py-3.5 px-4 rounded-xl font-bold text-amber-50 bg-[#0A2A1E] hover:bg-[#144634] shadow-lg transition-all duration-300 hover:-translate-y-0.5 flex items-center justify-center gap-2"
                  >
                    <Search className="w-4 h-4 text-amber-400" />
                    Find Your Matches
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SACRED 4-STAGE JOURNEY RIBBON */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 relative z-20">
        <div className="bg-white/95 backdrop-blur-md rounded-3xl p-6 sm:p-8 kashmiri-border grid grid-cols-1 md:grid-cols-4 gap-6 shadow-xl">
          {[
            {
              step: "01",
              icon: Sparkles,
              title: "Confidential Application",
              desc: "Apply for yourself or as parents with verified identity credentials.",
            },
            {
              step: "02",
              icon: Clock,
              title: "Admin Desk Verification",
              desc: "Our Srinagar team reviews and approves every signup before activation.",
            },
            {
              step: "03",
              icon: Search,
              title: "Aligned Discovery",
              desc: "Explore mutually compatible profiles with transparent match insights.",
            },
            {
              step: "04",
              icon: HeartHandshake,
              title: "Consented Introductions",
              desc: "Exchange messages and family details only after mutual acceptance.",
            },
          ].map((item, idx) => (
            <div
              key={item.step}
              className={`flex flex-col gap-2.5 p-4 rounded-2xl hover:bg-[#FAF7F0] transition-colors kv-animate-fade-up kv-stagger-${idx + 1}`}
            >
              <div className="flex items-center justify-between">
                <span className="p-2.5 rounded-xl bg-emerald-50 text-emerald-900 border border-emerald-200/80">
                  <item.icon className="w-4 h-4 text-amber-700" />
                </span>
                <span className="font-serif text-lg font-bold text-amber-600/80">
                  {item.step}
                </span>
              </div>
              <h3 className="font-serif font-bold text-base text-emerald-950 pt-1">
                {item.title}
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURED PROFILES ARCHIVAL GALLERY */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
          <div className="space-y-1.5">
            <span className="inline-block text-xs font-bold uppercase tracking-widest text-amber-800 bg-amber-100/90 px-3 py-1 rounded-full border border-amber-300/60">
              Admin-Approved Circle
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-emerald-950">
              Distinguished Kashmiri Profiles
            </h2>
            <p className="text-stone-600 text-sm">
              Every featured member below has passed strict community and verification screening.
            </p>
          </div>
          <Link
            href="/discover"
            className="inline-flex items-center gap-2 text-sm font-bold text-emerald-950 bg-white px-5 py-2.5 rounded-xl border border-amber-400/50 hover:bg-[#0A2A1E] hover:text-amber-200 transition-all shadow-xs"
          >
            Find Your Matches
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featuredProfiles.map((p) => {
            const isPhotoLocked = p.photoLocked ?? !p.primaryPhotoUrl;
            const authorizedPhotoSrc = !isPhotoLocked
              ? p.primaryPhotoUrl || getDefaultProfilePlaceholder(p.user.gender)
              : null;

            return (
              <div
                key={p.id}
                className="bg-white rounded-3xl overflow-hidden border border-stone-200/90 kv-card-royal flex flex-col justify-between group"
              >
                <div className="bg-gradient-to-br from-[#0A2A1E] via-[#0F382A] to-[#144634] p-5 text-white border-b border-amber-400/25">
                  <div className="flex items-center justify-between">
                    <span className="bg-emerald-950/90 text-amber-300 text-xs font-semibold px-3 py-1 rounded-full inline-flex items-center gap-1 border border-amber-400/35 shadow-sm">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Verified
                    </span>
                    <Lock className="w-4 h-4 text-amber-300/80" />
                  </div>
                  <div className="mt-5 flex items-center gap-3.5">
                    {authorizedPhotoSrc ? (
                      <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-amber-300 shadow-md bg-emerald-950 shrink-0">
                        <img
                          src={authorizedPhotoSrc}
                          alt={`${p.user.fullName} profile photo`}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div
                        className="w-16 h-16 rounded-2xl border border-amber-400/35 bg-emerald-950/80 flex items-center justify-center shrink-0 shadow-inner"
                        title="Unlock profile to view member photograph"
                      >
                        <Lock className="w-5 h-5 text-amber-300/85" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-[11px] uppercase tracking-widest text-amber-300/90 font-semibold">
                        Profile Name
                      </p>
                      <p className="font-serif font-bold text-xl leading-tight mt-0.5 text-white truncate">
                        {p.user.fullName}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-5 space-y-4 flex-1 flex flex-col justify-between bg-gradient-to-b from-white to-[#FAF7F0]/70">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm text-emerald-950 bg-[#FDFBF7] px-3 py-2.5 rounded-2xl border border-stone-200/80">
                      <MapPin className="w-4 h-4 text-amber-700 flex-shrink-0" />
                      <div>
                        <span className="text-[11px] uppercase tracking-wider text-stone-500 block leading-none">
                          District
                        </span>
                        <span className="font-semibold text-sm">{p.district}</span>
                      </div>
                    </div>
                    <p className="text-xs text-stone-500 leading-relaxed">
                      {isPhotoLocked
                        ? "Complete personal profile & photo locked for member privacy."
                        : "Verified primary portrait displayed in accordance with privacy access."}
                    </p>
                  </div>

                  <Link
                    href={`/profiles/${p.id}`}
                    className="w-full py-2.5 text-center text-xs font-bold text-white bg-[#0A2A1E] hover:bg-[#144634] rounded-xl transition-all duration-300 flex items-center justify-center gap-1.5"
                  >
                    <Lock className="w-3.5 h-3.5 text-amber-300" />
                    View Full Profile
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* HERITAGE & VERIFICATION COMMITMENT BAND */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="kashmiri-gradient kv-khatamband-bg text-white rounded-3xl p-8 sm:p-12 lg:p-16 border border-amber-500/35 relative overflow-hidden shadow-2xl">
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <span className="text-xs font-bold uppercase tracking-widest text-amber-300 bg-white/10 px-3 py-1 rounded-full border border-amber-400/30">
                Preserving Kashmiriyat
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-amber-50 leading-tight">
                Why Families Entrust Their Future to {BRAND_NAME}
              </h2>
              <p className="text-stone-200/90 text-sm sm:text-base leading-relaxed">
                Traditional Kashmiri alliances rely on honor, elder blessings, and family clarity. We blend
                warm cultural heritage with strict moderation controls.
              </p>

              <div className="space-y-4 pt-2">
                {[
                  {
                    title: "Human-Approved Registrations",
                    desc: "New accounts await verification from our administrators before any discovery or messaging access.",
                  },
                  {
                    title: "Selective Photo & Contact Shielding",
                    desc: "Conceal portrait images or phone numbers until an explicit mutual acceptance is formed.",
                  },
                  {
                    title: "Calm, Respectful Architecture",
                    desc: "No noisy swiping gimmicks or public feeds — designed thoughtfully for sincere alliances.",
                  },
                ].map((point) => (
                  <div key={point.title} className="flex items-start gap-3.5">
                    <CheckCircle2 className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-semibold text-white text-sm">{point.title}</h4>
                      <p className="text-xs text-stone-300">{point.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="kv-glass-emerald p-8 sm:p-10 rounded-3xl space-y-6 shadow-xl">
              <div className="flex items-center gap-3 border-b border-amber-400/20 pb-4">
                <Award className="w-8 h-8 text-amber-400" />
                <div>
                  <h4 className="font-serif font-bold text-xl text-amber-100">Our Sacred Covenant</h4>
                  <p className="text-xs text-stone-300">Dignity, Verification &amp; Heritage</p>
                </div>
              </div>
              <p className="text-stone-200 text-sm leading-relaxed italic">
                &ldquo;In Kashmir, marriage unites two honorable families into lifelong companionship guided by
                faith, grace, and shared lineage.&rdquo;
              </p>
              <div className="pt-2 flex flex-col sm:flex-row gap-3">
                <Link
                  href="/register"
                  className="flex-1 text-center py-3.5 px-6 rounded-xl font-bold text-emerald-950 kashmiri-gold-gradient hover:brightness-105 shadow-lg transition-all"
                >
                  Apply for Verification
                </Link>
                <Link
                  href="/pricing"
                  className="flex-1 text-center py-3.5 px-6 rounded-xl font-semibold text-amber-100 border border-amber-400/40 hover:bg-white/10 transition-colors"
                >
                  View Membership Plans
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ILLUSTRATIVE FAMILY REFLECTIONS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto space-y-2 mb-12">
          <span className="text-xs font-bold uppercase tracking-widest text-amber-700">
            Sample Experiences (Illustrative Preview)
          </span>
          <h2 className="font-serif text-3xl font-bold text-emerald-950">
            Reflections from Kashmiri Families
          </h2>
          <p className="text-stone-600 text-xs">
            *Illustrative sample stories representing the experience {BRAND_NAME} is crafted to serve.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              quote:
                "Coordinating an alliance for my son in Srinagar while stationed abroad felt effortless and dignified through the family controls.",
              author: "Ghulam Hassan Qadri",
              meta: "Parent • Dubai / Srinagar",
            },
            {
              quote:
                "The admin verification queue and selective photo blurring gave me peace of mind from my very first day on the platform.",
              author: "Dr. Aasiya M.",
              meta: "Member • Anantnag",
            },
            {
              quote:
                "Refined, calm, and deeply attuned to Kashmiri culture. Compatibility insights kept family conversations clear and respectful.",
              author: "Bilal Ahmad Shah",
              meta: "Member • Baramulla",
            },
          ].map((item) => (
            <div
              key={item.author}
              className="bg-white p-7 rounded-3xl border border-stone-200 kv-card-royal space-y-4"
            >
              <div className="flex items-center gap-1 text-amber-500 text-sm">{"★".repeat(5)}</div>
              <p className="text-stone-700 text-sm leading-relaxed italic">
                &ldquo;{item.quote}&rdquo;
              </p>
              <div className="pt-3 border-t border-stone-100">
                <p className="font-serif font-bold text-sm text-emerald-950">{item.author}</p>
                <p className="text-xs text-stone-500">{item.meta}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FREQUENTLY ASKED QUESTIONS */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-2 mb-10">
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-900">
            Essential Guidance
          </span>
          <h2 className="font-serif text-3xl font-bold text-emerald-950">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="space-y-4">
          {[
            {
              q: "How does admin verification work after signup?",
              a: "Once you submit your registration, your account enters our Srinagar verification queue. An administrator reviews your details and approves your account so you can sign in and access verified matches.",
            },
            {
              q: `Is ${BRAND_NAME} tailored for Kashmiri families and elders?`,
              a: "Yes. You can apply on behalf of yourself, your son/daughter, sibling, or relative, and customize family contact preferences directly in your dashboard.",
            },
            {
              q: "How are my photos and phone numbers safeguarded?",
              a: "Contact information remains hidden unless you have a mutual match or choose otherwise in Privacy Shields. You can also blur photos or restrict visibility exclusively to connected matches.",
            },
            {
              q: `How is ${BRAND_NAME} funded and how do memberships work?`,
              a: "Joining the core community is free. Optional Emerald and Royal tiers provide priority curation and extended support features cleanly without invasive advertising.",
            },
          ].map((faq) => (
            <details
              key={faq.q}
              className="group bg-white p-6 rounded-2xl border border-stone-200 transition-all open:ring-1 open:ring-amber-500/40 open:shadow-md"
            >
              <summary className="font-serif font-bold text-base text-emerald-950 cursor-pointer list-none flex items-center justify-between gap-4">
                <span>{faq.q}</span>
                <span className="text-amber-600 font-bold text-xl group-open:rotate-45 transition-transform duration-300">
                  +
                </span>
              </summary>
              <p className="text-stone-600 text-sm leading-relaxed mt-3 pt-3 border-t border-stone-100">
                {faq.a}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* FINAL CALL TO ACTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2">
        <div className="text-center kashmiri-gradient kv-khatamband-bg text-white p-12 sm:p-16 rounded-3xl border border-amber-500/40 shadow-2xl space-y-6">
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-amber-100">
            Begin Your Sacred Journey with {BRAND_NAME}
          </h2>
          <p className="text-stone-200 max-w-xl mx-auto text-sm sm:text-base leading-relaxed">
            Submit your confidential profile today. Join a calm, human-verified Kashmiri circle built around
            mutual respect.
          </p>
          <div className="pt-2">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl text-base font-bold text-emerald-950 kashmiri-gold-gradient hover:brightness-105 shadow-xl transition-all hover:-translate-y-0.5"
            >
              <Sparkles className="w-5 h-5" />
              Register for Free
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
