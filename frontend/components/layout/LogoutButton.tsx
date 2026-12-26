"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Loader2 } from "lucide-react";

interface LogoutButtonProps {
  variant?: "icon" | "drawer";
  onLoggedOut?: () => void;
}

export function LogoutButton({ variant = "icon", onLoggedOut }: LogoutButtonProps) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const lockRef = useRef(false);

  const handleLogout = async () => {
    if (lockRef.current) return;
    lockRef.current = true;
    setSigningOut(true);

    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: {
          Accept: "application/json",
        },
      });
      onLoggedOut?.();
      router.push("/login");
      router.refresh();
    } catch {
      router.push("/login");
    } finally {
      setSigningOut(false);
      lockRef.current = false;
    }
  };

  if (variant === "drawer") {
    return (
      <button
        type="button"
        onClick={handleLogout}
        disabled={signingOut}
        className="w-full flex items-center gap-2 py-2.5 text-sm font-medium text-red-700 disabled:opacity-60 cursor-pointer"
      >
        {signingOut ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <LogOut className="w-4 h-4" />
        )}
        {signingOut ? "Signing out..." : "Sign Out"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={signingOut}
      title="Logout"
      aria-label={signingOut ? "Signing out" : "Logout"}
      className="p-2 rounded-full text-stone-500 hover:bg-red-50 hover:text-red-700 transition-colors disabled:opacity-60 cursor-pointer"
    >
      {signingOut ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        <LogOut className="w-4 h-4" />
      )}
    </button>
  );
}
