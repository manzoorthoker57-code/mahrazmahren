"use client";

import { useState } from "react";
import { Lock, ShieldCheck, Star } from "lucide-react";

export interface GalleryPhotoItem {
  id: string;
  url: string;
  isPrimary?: boolean;
  caption?: string | null;
}

const FALLBACK_PORTRAIT =
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400";

export function ProfilePhotoGallery({
  photos,
  fullName,
  isVerified,
  photoPrivacyRestricted = false,
}: {
  photos: GalleryPhotoItem[];
  fullName: string;
  isVerified?: boolean;
  photoPrivacyRestricted?: boolean;
}) {
  const orderedPhotos =
    photos.length > 0
      ? [...photos].sort((a, b) => Number(Boolean(b.isPrimary)) - Number(Boolean(a.isPrimary)))
      : [];

  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);

  if (photoPrivacyRestricted) {
    return (
      <div className="flex flex-col items-center space-y-2">
        <div className="w-56 h-56 sm:w-64 sm:h-64 rounded-3xl border-4 border-amber-300 shadow-xl bg-gradient-to-br from-[#0F382A] to-emerald-900 flex flex-col items-center justify-center p-6 text-center text-white relative">
          <Lock className="w-9 h-9 text-amber-300 mb-3" />
          <p className="font-serif font-bold text-sm text-amber-200">
            Photographs Protected
          </p>
          <p className="text-[11px] text-stone-200 mt-1 leading-relaxed">
            Member restricts full photos to mutually accepted matches.
          </p>
          {isVerified && (
            <div className="absolute top-3 right-3 bg-emerald-950/90 text-amber-300 text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 border border-amber-400/40">
              <ShieldCheck className="w-3.5 h-3.5" /> Verified
            </div>
          )}
        </div>
      </div>
    );
  }

  const activePhoto =
    (selectedPhotoId ? orderedPhotos.find((p) => p.id === selectedPhotoId) : null) ||
    orderedPhotos[0] ||
    null;
  const displaySrc = activePhoto?.url || FALLBACK_PORTRAIT;

  return (
    <div className="flex flex-col items-center space-y-3">
      <div className="w-56 h-56 sm:w-64 sm:h-64 rounded-3xl overflow-hidden border-4 border-amber-300 shadow-xl bg-stone-100 relative">
        <img
          src={displaySrc}
          alt={`${fullName} profile photograph`}
          className="w-full h-full object-cover"
        />
        {isVerified && (
          <div className="absolute top-3 right-3 bg-emerald-900/90 text-amber-300 text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 border border-amber-400/40">
            <ShieldCheck className="w-3.5 h-3.5" /> Verified
          </div>
        )}
        {activePhoto?.isPrimary && orderedPhotos.length > 1 && (
          <div className="absolute bottom-3 left-3 bg-amber-400 text-emerald-950 text-[10px] font-bold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 shadow-xs">
            <Star className="w-3 h-3 fill-emerald-950" /> Primary Photo
          </div>
        )}
      </div>

      {orderedPhotos.length > 1 && (
        <div
          className="flex items-center justify-center flex-wrap gap-2 max-w-[260px]"
          aria-label="Profile photo thumbnails"
        >
          {orderedPhotos.map((photo, idx) => {
            const isActive = activePhoto?.id === photo.id;
            return (
              <button
                key={photo.id}
                type="button"
                onClick={() => setSelectedPhotoId(photo.id)}
                aria-label={`View photo ${idx + 1}${photo.isPrimary ? " (Primary)" : ""}`}
                className={`w-12 h-12 rounded-xl overflow-hidden border-2 transition-all ${
                  isActive
                    ? "border-emerald-900 ring-2 ring-amber-400 scale-105"
                    : "border-stone-200 hover:border-amber-400 opacity-80 hover:opacity-100"
                }`}
              >
                <img
                  src={photo.url}
                  alt={`${fullName} thumbnail ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
