"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Compass, Heart, MessageSquare, User } from "lucide-react";

interface MobileNavProps {
  user?: {
    id: string;
    fullName?: string;
    role?: string;
    unreadMessages?: number;
    unreadNotifications?: number;
  } | null;
}

export function MobileNav({ user }: MobileNavProps) {
  const pathname = usePathname();

  const navItems = [
    { label: "Home", href: "/", icon: Home },
    { label: "Find Matches", href: "/discover", icon: Compass },
    { label: "Interests", href: user ? "/dashboard/interests" : "/login", icon: Heart },
    {
      label: "Messages",
      href: user ? "/dashboard/messages" : "/login",
      icon: MessageSquare,
      badge: (user?.unreadMessages ?? 0) > 0,
    },
    { label: "Profile", href: user ? "/dashboard" : "/login", icon: User },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FAF8F5]/95 backdrop-blur-md border-t border-[#E6DECB] py-2 px-3 shadow-lg">
      <div className="flex items-center justify-around">
        {navItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
          const Icon = item.icon;

          return (
            <Link
              key={item.label}
              href={item.href}
              className={`flex flex-col items-center gap-1 py-1 px-2.5 rounded-xl transition-all relative ${
                isActive ? "text-[#0F382A] font-bold" : "text-stone-500 hover:text-stone-900"
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 ${isActive ? "text-[#0F382A] stroke-[2.4]" : "stroke-[1.8]"}`} />
                {item.badge && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 bg-amber-500 rounded-full" />
                )}
              </div>
              <span className="text-[10px] tracking-tight">{item.label}</span>
              {isActive && (
                <span className="w-1.5 h-1.5 bg-amber-500 rounded-full absolute -bottom-1" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
