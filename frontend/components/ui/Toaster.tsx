"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from "lucide-react";
import { registerUnauthorizedHandler } from "@frontend/lib/api-client";
import { dismissToast, subscribeToasts, type ToastItem, type ToastType } from "@frontend/lib/toast-bus";

const STYLE_BY_TYPE: Record<ToastType, { container: string; iconColor: string; label: string }> = {
  success: {
    container: "bg-[#0F382A] text-amber-50 border-amber-400/50",
    iconColor: "text-amber-300",
    label: "Success",
  },
  error: {
    container: "bg-red-950 text-red-50 border-red-400/50",
    iconColor: "text-red-300",
    label: "Error",
  },
  warning: {
    container: "bg-amber-950 text-amber-50 border-amber-400/60",
    iconColor: "text-amber-300",
    label: "Notice",
  },
  info: {
    container: "bg-stone-900 text-stone-50 border-stone-500/50",
    iconColor: "text-amber-300",
    label: "Info",
  },
};

function ToastIcon({ type, className }: { type: ToastType; className: string }) {
  switch (type) {
    case "success":
      return <CheckCircle2 className={className} />;
    case "error":
      return <AlertCircle className={className} />;
    case "warning":
      return <AlertTriangle className={className} />;
    default:
      return <Info className={className} />;
  }
}

export function Toaster() {
  const router = useRouter();
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    registerUnauthorizedHandler((path) => router.push(path));
    const unsubscribe = subscribeToasts(setToasts);
    return () => {
      registerUnauthorizedHandler(null);
      unsubscribe();
    };
  }, [router]);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed top-20 right-4 z-[100] flex flex-col gap-2.5 w-full max-w-sm pointer-events-none px-2 sm:px-0"
    >
      {toasts.map((item) => {
        const style = STYLE_BY_TYPE[item.type];
        return (
          <div
            key={item.id}
            role={item.type === "error" ? "alert" : "status"}
            className={`pointer-events-auto flex items-start gap-3 p-4 rounded-2xl border shadow-xl backdrop-blur-md transition-all ${style.container}`}
          >
            <ToastIcon type={item.type} className={`w-5 h-5 flex-shrink-0 mt-0.5 ${style.iconColor}`} />
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider opacity-80">{style.label}</p>
              <p className="text-xs sm:text-sm font-medium leading-snug break-words mt-0.5">
                {item.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(item.id)}
              aria-label="Dismiss notification"
              className="p-1 rounded-lg opacity-70 hover:opacity-100 hover:bg-white/10 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
