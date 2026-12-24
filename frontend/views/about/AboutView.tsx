import { BrandLogo } from "@frontend/components/ui/BrandLogo";
import { BRAND_NAME, BRAND_TAGLINE } from "@frontend/lib/brand";
import { Heart, Shield, Award, Users, MapPin, Compass } from "lucide-react";

export function AboutView() {
  return (
    <div className="py-16 space-y-16 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="text-center space-y-4">
        <span className="text-xs font-bold uppercase tracking-widest text-amber-700 bg-amber-100 px-3.5 py-1 rounded-full">
          Cultural Heritage & Mission
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl font-bold text-emerald-950">
          {BRAND_TAGLINE}
        </h1>
        <p className="text-stone-600 max-w-2xl mx-auto text-base sm:text-lg">
          Connecting Kashmiri hearts and families across the valley and the diaspora with honor, mutual respect, and authentic roots.
        </p>
      </div>

      {/* Main Narrative Card */}
      <div className="bg-white p-8 sm:p-12 rounded-3xl border border-stone-200 shadow-sm space-y-8 leading-relaxed text-stone-700">
        <div>
          <h2 className="font-serif text-2xl font-bold text-emerald-950 mb-3">
            Our Cultural Genesis
          </h2>
          <p className="text-sm sm:text-base">
            In Kashmiri tradition, a wedding is not a fleeting ceremony; it is a sacred covenant — the Groom and the Bride coming together under the blessings of elders, steeped in the timeless spirit of Kashmiriyat.
          </p>
          <p className="mt-3 text-sm sm:text-base">
            For generations, families in Kashmir depended on trusted community intermediaries (known as <em>Manzimyor</em>) who safeguarded dignity and ensured mutual respect. In today’s interconnected world, Kashmiri professionals and families reside across Srinagar, Delhi, Bengaluru, London, Dubai, and beyond. {BRAND_NAME} was created to restore that trusted bridge.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-stone-200">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-900 flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <h3 className="font-serif font-bold text-emerald-950 text-base">Uncompromising Trust</h3>
            <p className="text-xs text-stone-600">Every profile is examined by our verification team to ensure genuine intentions and protect family honor.</p>
          </div>

          <div className="space-y-2">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-900 flex items-center justify-center">
              <Heart className="w-5 h-5" />
            </div>
            <h3 className="font-serif font-bold text-emerald-950 text-base">Cultural Authenticity</h3>
            <p className="text-xs text-stone-600">Deep recognition of Kashmiri regional districts, community values, language fluency, and family expectations.</p>
          </div>

          <div className="space-y-2">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-900 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="font-serif font-bold text-emerald-950 text-base">Family Dignity</h3>
            <p className="text-xs text-stone-600">Parents and guardians have dedicated tools to participate comfortably, maintaining the grace of family alliances.</p>
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-[#0F382A] text-stone-200 border border-amber-500/30">
          <h3 className="font-serif text-lg font-bold text-amber-300 mb-2">Our Operating Promise</h3>
          <p className="text-xs sm:text-sm leading-relaxed">
            {BRAND_NAME} is not a casual dating app or a commercial advertisement board. We do not sell user data, allow unsolicited harassment, or encourage superficial interactions. Every feature is crafted to foster solemn matrimonial companionship.
          </p>
        </div>
      </div>
    </div>
  );
}
