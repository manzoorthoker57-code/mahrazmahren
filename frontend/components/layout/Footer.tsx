import Link from "next/link";
import { BrandLogo } from "../ui/BrandLogo";
import {
  BRAND_CONTACT_EMAIL,
  BRAND_CONTACT_LOCATION,
  BRAND_CONTACT_PHONES,
  BRAND_MOTTO,
  BRAND_NAME,
} from "@frontend/lib/brand";
import { Shield, Heart, Lock, Phone, Mail, MapPin } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-[#081F17] kv-khatamband-bg text-stone-300 pt-16 pb-24 md:pb-12 border-t border-amber-500/35 relative">
      <div className="kv-ornamental-rule absolute top-0 inset-x-0" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-stone-700/60">
          {/* Brand Column */}
          <div className="lg:col-span-2 space-y-4">
            <BrandLogo variant="light" size="lg" withTagline={true} />
            <p className="text-stone-300 text-sm leading-relaxed max-w-sm pt-2">
              The premier, culturally authentic matrimonial platform for Kashmiri families worldwide. Built with deep respect for Kashmiriyat, faith, privacy, and family values.
            </p>
            <div className="flex items-center gap-4 pt-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-950 text-amber-300 border border-amber-500/30">
                <Shield className="w-3.5 h-3.5" /> 100% Verified Kashmiri Profiles
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-950 text-emerald-200 border border-emerald-500/30">
                <Lock className="w-3.5 h-3.5" /> Privacy First
              </span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h4 className="text-amber-400 font-serif font-semibold text-base tracking-wide">
              Quick Links
            </h4>
            <ul className="space-y-2 text-sm text-stone-300">
              <li>
                <Link href="/discover" className="hover:text-amber-300 transition-colors">
                  Find Your Matches
                </Link>
              </li>
              <li>
                <Link href="/how-it-works" className="hover:text-amber-300 transition-colors">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/pricing" className="hover:text-amber-300 transition-colors">
                  Membership Plans
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-amber-300 transition-colors">
                  About Kashmiriyat
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-amber-300 transition-colors">
                  Register for Free
                </Link>
              </li>
            </ul>
          </div>

          {/* Trust & Safety */}
          <div className="space-y-3">
            <h4 className="text-amber-400 font-serif font-semibold text-base tracking-wide">
              Trust & Legal
            </h4>
            <ul className="space-y-2 text-sm text-stone-300">
              <li>
                <Link href="/safety" className="hover:text-amber-300 transition-colors">
                  Matrimonial Safety
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-amber-300 transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-amber-300 transition-colors">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="/community-guidelines" className="hover:text-amber-300 transition-colors">
                  Community Guidelines
                </Link>
              </li>
              <li>
                <Link href="/refund-policy" className="hover:text-amber-300 transition-colors">
                  Refund & Cancellation
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Details */}
          <div className="space-y-3">
            <h4 className="text-amber-400 font-serif font-semibold text-base tracking-wide">
              Reach Our Team
            </h4>
            <div className="space-y-2.5 text-sm text-stone-300">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">{BRAND_NAME}</p>
                  <p>{BRAND_CONTACT_LOCATION}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                <div className="flex flex-col space-y-1">
                  {BRAND_CONTACT_PHONES.map((phone) => (
                    <a
                      key={phone}
                      href={`tel:${phone}`}
                      className="hover:text-amber-300 transition-colors"
                    >
                      {phone}
                    </a>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-amber-400 flex-shrink-0" />
                <a
                  href={`mailto:${BRAND_CONTACT_EMAIL}`}
                  className="hover:text-amber-300 transition-colors break-all"
                >
                  {BRAND_CONTACT_EMAIL}
                </a>
              </div>
              <Link
                href="/contact"
                className="inline-block mt-2 text-xs font-semibold text-amber-300 hover:text-white underline underline-offset-4"
              >
                Send Us an Inquiry →
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom copyright & legal disclaimers */}
        <div className="pt-8 flex flex-col md:flex-row items-center justify-between text-xs text-stone-400 gap-4">
          <p>© {new Date().getFullYear()} {BRAND_NAME}. All rights reserved. “{BRAND_MOTTO}”</p>
          <div className="flex items-center gap-6">
            <span>Built with respect & dignity for the Kashmiri Community</span>
            <span className="flex items-center gap-1 text-amber-400">
              <Heart className="w-3.5 h-3.5 fill-current" /> Kashmiriyat
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
