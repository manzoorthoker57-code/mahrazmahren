import Link from "next/link";
import { BrandLogo } from "../ui/BrandLogo";
import { Compass, Sparkles } from "lucide-react";

export function NavbarShell() {
  return (
    <header className="sticky top-0 z-50 border-b border-stone-200/80 bg-[#FAF7F0]/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          <Link href="/" className="flex-shrink-0 flex items-center">
            <BrandLogo size="md" />
          </Link>

          <nav className="hidden md:flex items-center space-x-8">
            <Link href="/" className="text-sm font-medium text-stone-700 hover:text-emerald-900">
              Home
            </Link>
            <Link
              href="/discover"
              className="text-sm font-medium text-stone-700 hover:text-emerald-900 flex items-center gap-1.5"
            >
              <Compass className="w-4 h-4 text-amber-600" />
              Find Your Matches
            </Link>
            <Link href="/pricing" className="text-sm font-medium text-stone-700 hover:text-emerald-900">
              Membership
            </Link>
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <span className="h-9 w-24 rounded-xl bg-stone-200/70 animate-pulse" />
            <span className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-amber-50 bg-[#0F382A] rounded-xl opacity-80">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              Account
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
