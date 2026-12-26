"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { FilterX, Search, Loader2 } from "lucide-react";
import { KASHMIR_DISTRICTS, DISCOVER_PROFESSIONS } from "@frontend/lib/constants";

interface DiscoverFilterFormProps {
  params: {
    gender?: string;
    minAge?: string;
    maxAge?: string;
    district?: string;
    education?: string;
    profession?: string;
  };
}

export function DiscoverFilterForm({ params }: DiscoverFilterFormProps) {
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = (_e: FormEvent<HTMLFormElement>) => {
    setSubmitting(true);
  };

  return (
    <form
      method="GET"
      action="/discover"
      onSubmit={handleSubmit}
      className="pt-5 border-t border-amber-400/20 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
    >
      <div>
        <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-200 mb-1">
          Seeking
        </label>
        <select
          name="gender"
          defaultValue={params.gender || ""}
          className="w-full p-2.5 bg-white text-stone-900 rounded-xl text-xs font-medium outline-hidden"
        >
          <option value="">All Genders</option>
          <option value="FEMALE">Kashmiri Bride (Female)</option>
          <option value="MALE">Kashmiri Groom (Male)</option>
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-200 mb-1">
            Min Age
          </label>
          <input
            type="number"
            name="minAge"
            min={18}
            max={90}
            defaultValue={params.minAge || ""}
            placeholder="18"
            className="w-full p-2.5 bg-white text-stone-900 rounded-xl text-xs font-medium outline-hidden"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-200 mb-1">
            Max Age
          </label>
          <input
            type="number"
            name="maxAge"
            min={18}
            max={90}
            defaultValue={params.maxAge || ""}
            placeholder="60"
            className="w-full p-2.5 bg-white text-stone-900 rounded-xl text-xs font-medium outline-hidden"
          />
        </div>
      </div>

      <div>
        <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-200 mb-1">
          District
        </label>
        <select
          name="district"
          defaultValue={params.district || ""}
          className="w-full p-2.5 bg-white text-stone-900 rounded-xl text-xs font-medium outline-hidden"
        >
          <option value="">All Districts</option>
          {KASHMIR_DISTRICTS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-200 mb-1">
          Education
        </label>
        <select
          name="education"
          defaultValue={params.education || ""}
          className="w-full p-2.5 bg-white text-stone-900 rounded-xl text-xs font-medium outline-hidden"
        >
          <option value="">Any Degree</option>
          <option value="Doctor">Medical / Doctor</option>
          <option value="Engineering">Engineering</option>
          <option value="Master">Masters Degree</option>
          <option value="Bachelor">Bachelors Degree</option>
        </select>
      </div>

      <div>
        <label
          htmlFor="discover-profession"
          className="block text-[11px] font-bold uppercase tracking-wider text-amber-200 mb-1"
        >
          Profession
        </label>
        <select
          id="discover-profession"
          name="profession"
          defaultValue={params.profession || ""}
          className="w-full p-2.5 bg-white text-stone-900 rounded-xl text-xs font-medium outline-hidden"
        >
          <option value="">Any Profession</option>
          {DISCOVER_PROFESSIONS.map((prof) => (
            <option key={prof} value={prof}>
              {prof}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-end gap-2">
        <button
          type="submit"
          disabled={submitting}
          className="flex-1 py-2.5 px-4 kashmiri-gold-gradient hover:brightness-105 text-emerald-950 font-bold rounded-xl text-xs shadow-md transition-all flex items-center justify-center gap-1.5 disabled:opacity-75 cursor-pointer"
        >
          {submitting ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Searching...
            </>
          ) : (
            <>
              <Search className="w-3.5 h-3.5" />
              Apply Filters
            </>
          )}
        </button>
        <Link
          href="/discover"
          onClick={() => setSubmitting(true)}
          className="p-2.5 bg-emerald-950 hover:bg-emerald-900 text-amber-300 rounded-xl border border-amber-500/35 flex items-center justify-center"
          title="Reset Filters"
        >
          <FilterX className="w-4 h-4" />
        </Link>
      </div>
    </form>
  );
}
