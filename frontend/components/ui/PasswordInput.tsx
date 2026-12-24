"use client";

import { useState, type InputHTMLAttributes } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";

type PasswordInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type">;

/** Returns the input type and accessible label for the current visibility state. */
export function getPasswordVisibilityState(isVisible: boolean) {
  return {
    inputType: isVisible ? "text" : "password",
    toggleLabel: isVisible ? "Hide password" : "Show password",
  } as const;
}

/**
 * Password field with an accessible inline visibility toggle.
 * Keeps its own local visibility state so paired inputs toggle independently.
 */
export function PasswordInput({ className = "", ...props }: PasswordInputProps) {
  const [showPassword, setShowPassword] = useState(false);
  const { inputType, toggleLabel } = getPasswordVisibilityState(showPassword);

  return (
    <div className="relative">
      <Lock
        className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
        aria-hidden="true"
      />
      <input
        {...props}
        type={inputType}
        className={`w-full pl-10 pr-11 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 focus:bg-white outline-hidden ${className}`.trim()}
      />
      <button
        type="button"
        onClick={() => setShowPassword((prev) => !prev)}
        aria-label={toggleLabel}
        aria-pressed={showPassword}
        title={toggleLabel}
        className="absolute right-1.5 top-1/2 -translate-y-1/2 p-2 rounded-lg text-stone-400 hover:text-emerald-900 hover:bg-stone-200/60 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-800 transition-colors cursor-pointer"
      >
        {showPassword ? (
          <EyeOff className="w-4 h-4" aria-hidden="true" />
        ) : (
          <Eye className="w-4 h-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
