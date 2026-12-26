"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "../ui/BrandLogo";
import { LogoutButton } from "./LogoutButton";
import {
  Heart,
  MessageSquare,
  Compass,
  User,
  Shield,
  Menu,
  X,
  Bell,
  Sparkles,
  Coins,
} from "lucide-react";

interface NavbarProps {
  user?: {
    id: string;
    fullName: string;
    role: string;
    unreadMessages?: number;
    unreadNotifications?: number;
  } | null;
}

export function Navbar({ user }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();

  const isCurrent = (path: string) => pathname === path;

  const navLinkClass = (path: string) =>
    `relative py-1 text-sm font-medium transition-colors after:content-[''] after:absolute after:left-0 after:right-0 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-amber-500 after:transition-transform after:duration-300 ${isCurrent(path)
      ? "text-emerald-950 font-bold after:scale-x-100"
      : "text-stone-700 hover:text-emerald-900 after:scale-x-0 hover:after:scale-x-100"
    }`;

  return (
    <header className="sticky top-0 z-50 bg-[#FAF7F0]/92 backdrop-blur-lg border-b border-[#E5DAC0] shadow-xs transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <div className="flex-shrink-0">
            <BrandLogo size="md" />
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-7">
            <Link href="/" className={navLinkClass("/")}>
              Home
            </Link>
            <Link
              href="/discover"
              className={`${navLinkClass("/discover")} flex items-center gap-1.5`}
            >
              <Compass className="w-4 h-4 text-amber-600" />
              Find Your Matches
            </Link>
            <Link href="/how-it-works" className={navLinkClass("/how-it-works")}>
              How It Works
            </Link>
            <Link href="/pricing" className={navLinkClass("/pricing")}>
              Membership
            </Link>
            <Link href="/about" className={navLinkClass("/about")}>
              About Kashmiriyat
            </Link>
            <Link href="/contact" className={navLinkClass("/contact")}>
              Help & Contact
            </Link>
          </nav>

          {/* User actions / Auth links */}
          <div className="hidden md:flex items-center gap-4">
            {user ? (
              <div className="flex items-center gap-3">
                {user.role === "ADMIN" || user.role === "SUPER_ADMIN" || user.role === "MODERATOR" ? (
                  <Link
                    href="/admin"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-amber-100 text-amber-900 border border-amber-300 hover:bg-amber-200 transition-colors"
                  >
                    <Shield className="w-3.5 h-3.5" />
                    Admin Panel
                  </Link>
                ) : null}

                <Link
                  href="/dashboard/notifications"
                  className="p-2 text-stone-600 hover:text-emerald-900 hover:bg-stone-100 rounded-full relative transition-colors"
                  title="Notifications"
                >
                  <Bell className="w-5 h-5" />
                  {(user.unreadNotifications ?? 0) > 0 && (
                    <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-amber-500 rounded-full ring-2 ring-white" />
                  )}
                </Link>

                <Link
                  href="/dashboard/messages"
                  className="p-2 text-stone-600 hover:text-emerald-900 hover:bg-stone-100 rounded-full relative transition-colors"
                  title="Messages"
                >
                  <MessageSquare className="w-5 h-5" />
                  {(user.unreadMessages ?? 0) > 0 && (
                    <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-emerald-600 rounded-full ring-2 ring-white" />
                  )}
                </Link>

                <Link
                  href="/dashboard/credits"
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-amber-950 bg-amber-100 border border-amber-300 rounded-xl hover:bg-amber-200 transition-colors"
                  title="Profile Access Credits & Packages"
                >
                  <Coins className="w-3.5 h-3.5 text-amber-700" />
                  <span>Credits</span>
                </Link>

                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-xl hover:bg-emerald-100 transition-colors"
                >
                  <User className="w-4 h-4 text-emerald-800" />
                  <span>{user.fullName.split(" ")[0]}</span>
                </Link>

                <Link
                  href="/dashboard/profile/wizard"
                  title="Edit My Profile"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-emerald-950 bg-amber-100/80 hover:bg-amber-200 border border-amber-300/70 transition-colors"
                >
                  Edit My Profile
                </Link>
                <LogoutButton />
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Link
                  href="/login"
                  className="text-sm font-semibold text-emerald-950 px-4 py-2 rounded-xl hover:bg-stone-100 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-amber-50 bg-[#0F382A] hover:bg-[#164E3A] border border-amber-600/40 rounded-xl shadow-xs transition-all duration-200 hover:shadow-md"
                >
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  Register for Free
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="flex md:hidden items-center gap-2">
            {user && (
              <Link
                href="/dashboard/notifications"
                className="p-2 text-stone-700 hover:text-emerald-900 relative"
              >
                <Bell className="w-5 h-5" />
                {(user.unreadNotifications ?? 0) > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-amber-500 rounded-full" />
                )}
              </Link>
            )}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-stone-700 hover:text-emerald-950 rounded-lg focus:outline-hidden"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-[#E6DECB] bg-[#FAF8F5] px-4 pt-3 pb-6 space-y-3">
          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 text-base font-medium text-stone-800 rounded-md hover:bg-stone-100"
          >
            Home
          </Link>
          <Link
            href="/discover"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 text-base font-medium text-stone-800 rounded-md hover:bg-stone-100"
          >
            Find Your Matches
          </Link>
          <Link
            href="/how-it-works"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 text-base font-medium text-stone-800 rounded-md hover:bg-stone-100"
          >
            How It Works
          </Link>
          <Link
            href="/pricing"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 text-base font-medium text-stone-800 rounded-md hover:bg-stone-100"
          >
            Membership Plans
          </Link>
          <Link
            href="/about"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 text-base font-medium text-stone-800 rounded-md hover:bg-stone-100"
          >
            About Kashmiriyat
          </Link>
          <Link
            href="/contact"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 text-base font-medium text-stone-800 rounded-md hover:bg-stone-100"
          >
            Help & Contact
          </Link>

          <div className="pt-4 border-t border-stone-200">
            {user ? (
              <div className="space-y-2">
                <Link
                  href="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 font-medium text-emerald-900 bg-emerald-50 rounded-md"
                >
                  Dashboard ({user.fullName})
                </Link>
                <Link
                  href="/dashboard/credits"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 font-medium text-emerald-950 bg-amber-50 border border-amber-200 rounded-md"
                >
                  Profile Access Credits
                </Link>
                {user.role === "ADMIN" || user.role === "SUPER_ADMIN" || user.role === "MODERATOR" ? (
                  <Link
                    href="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 font-medium text-amber-900 bg-amber-50 rounded-md"
                  >
                    Admin Panel
                  </Link>
                ) : null}
                <Link
                  href="/dashboard/profile/wizard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 font-medium text-emerald-950 bg-emerald-50 border border-emerald-200 rounded-md"
                >
                  Edit My Profile
                </Link>
                <div className="px-3">
                  <LogoutButton variant="drawer" onLoggedOut={() => setMobileMenuOpen(false)} />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 pt-2">
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-center py-2.5 px-4 font-semibold text-emerald-950 border border-emerald-900/30 rounded-xl"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-center py-2.5 px-3 text-sm font-semibold text-amber-50 bg-[#0F382A] rounded-xl shadow-xs"
                >
                  Register for Free
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
