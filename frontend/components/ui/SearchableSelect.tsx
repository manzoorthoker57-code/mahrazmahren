"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";

const MAX_RENDERED_OPTIONS = 200;

export interface SearchableSelectProps {
  id?: string;
  label: string;
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  helperText?: string;
  disabled?: boolean;
  badgeText?: string;
}

export function SearchableSelect({
  id,
  label,
  options,
  value,
  onChange,
  placeholder = "Select an option",
  searchPlaceholder = "Type to search...",
  helperText,
  disabled = false,
  badgeText,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;

    function handleOutsideClick(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
        setQuery("");
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        setQuery("");
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      setTimeout(() => searchInputRef.current?.focus(), 0);
    }
  }, [open]);

  const filteredOptions = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return options;
    return options.filter((opt) => opt.toLowerCase().includes(trimmed));
  }, [options, query]);

  const visibleOptions = filteredOptions.slice(0, MAX_RENDERED_OPTIONS);
  const hasMoreMatches = filteredOptions.length > MAX_RENDERED_OPTIONS;

  return (
    <div ref={containerRef} className="relative">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <label
          htmlFor={id}
          className="block text-xs font-semibold text-stone-700 uppercase tracking-wider"
        >
          {label}
        </label>
        {badgeText && (
          <span className="text-[10px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
            {badgeText}
          </span>
        )}
      </div>

      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          if (disabled) return;
          setOpen((prev) => {
            if (prev) setQuery("");
            return !prev;
          });
        }}
        className={`w-full p-3 bg-stone-50 border rounded-xl text-sm flex items-center justify-between gap-2 text-left transition-colors focus:outline-hidden focus:ring-2 focus:ring-emerald-800 ${
          open ? "border-emerald-800 bg-white" : "border-stone-300"
        } ${disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer hover:border-emerald-700"}`}
      >
        <span className={value ? "text-emerald-950 font-medium truncate" : "text-stone-400 truncate"}>
          {value || placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-stone-500 shrink-0 transition-transform ${
            open ? "rotate-180 text-emerald-800" : ""
          }`}
        />
      </button>

      {open && !disabled && (
        <div
          role="listbox"
          aria-label={label}
          className="absolute z-40 mt-1.5 w-full bg-white border border-stone-300 rounded-2xl shadow-xl overflow-hidden"
        >
          <div className="p-2.5 border-b border-stone-200 bg-[#FAF7F0] flex items-center gap-2">
            <Search className="w-4 h-4 text-stone-400 shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full bg-transparent text-sm text-emerald-950 placeholder:text-stone-400 outline-hidden"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery("")}
                className="text-stone-400 hover:text-stone-600 p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="max-h-60 overflow-y-auto py-1">
            {visibleOptions.length === 0 ? (
              <p className="px-4 py-3 text-xs text-stone-500 text-center">
                No matching options found.
              </p>
            ) : (
              visibleOptions.map((option) => {
                const isSelected = option === value;
                return (
                  <button
                    key={option}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange(option);
                      setOpen(false);
                      setQuery("");
                    }}
                    className={`w-full px-3.5 py-2.5 text-left text-sm flex items-center justify-between gap-2 transition-colors ${
                      isSelected
                        ? "bg-emerald-50 text-emerald-950 font-semibold"
                        : "text-stone-700 hover:bg-stone-50"
                    }`}
                  >
                    <span className="truncate">{option}</span>
                    {isSelected && (
                      <Check className="w-4 h-4 text-emerald-800 shrink-0" />
                    )}
                  </button>
                );
              })
            )}
            {hasMoreMatches && (
              <p className="px-3.5 py-2 text-[11px] text-amber-800 bg-amber-50/70 border-t border-amber-100">
                Showing first {MAX_RENDERED_OPTIONS} of {filteredOptions.length} options — keep typing to narrow results.
              </p>
            )}
          </div>
        </div>
      )}

      {helperText && (
        <p className="text-[11px] text-stone-500 mt-1">{helperText}</p>
      )}
    </div>
  );
}
