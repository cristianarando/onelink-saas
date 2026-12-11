"use client";

import React, { useEffect, useState } from "react";
import { getContrastRatio, suggestAccessibleTextColor } from "@/lib/theme-engine";

export interface MobileStickyBarProps {
  sentinelId: string;
  displayName: string;
  username: string;
  avatarUrl?: string | null;
  accentColor?: string | null;
  isPageLight?: boolean;
}

export function MobileStickyBar({
  sentinelId,
  displayName,
  username,
  avatarUrl,
  accentColor = "#10b981",
  isPageLight = false,
}: MobileStickyBarProps) {
  const [visible, setVisible] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    const sentinel = document.getElementById(sentinelId);
    if (!sentinel || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const scrolledPastHero =
          entry.boundingClientRect.top < 0 && entry.intersectionRatio <= 0.25;
        setVisible(scrolledPastHero);
      },
      { threshold: [0, 0.25, 0.5] }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [sentinelId]);

  const accent = accentColor?.trim() || "#10b981";
  const surfaceBg = isPageLight ? "#ffffff" : "#09090b";
  const pillTextColor =
    getContrastRatio(accent, surfaceBg) >= 3.5
      ? accent
      : suggestAccessibleTextColor(surfaceBg);
  const initial = (displayName || username || "O").charAt(0).toUpperCase();

  return (
    <div
      aria-hidden={!visible}
      style={{ borderBottom: `2px solid ${accent}` }}
      className={`fixed inset-x-0 top-0 z-50 md:hidden backdrop-blur-md transition-all duration-200 ${
        isPageLight
          ? "bg-white/85 text-zinc-950 shadow-sm"
          : "bg-[#09090b]/85 text-white shadow-lg"
      } ${
        visible
          ? "translate-y-0 opacity-100"
          : "pointer-events-none -translate-y-full opacity-0"
      }`}
    >
      <div className="mx-auto flex max-w-120 items-center justify-between gap-3 px-4 py-2">
        <div className="flex min-w-0 items-center gap-2.5">
          {avatarUrl && !imgFailed ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={avatarUrl}
              alt=""
              onError={() => setImgFailed(true)}
              style={{ borderColor: accent }}
              className="w-7 h-7 rounded-full object-cover border shrink-0"
            />
          ) : (
            <div
              style={{ borderColor: accent }}
              className={`w-7 h-7 rounded-full border flex items-center justify-center text-xs font-bold shrink-0 ${
                isPageLight ? "bg-zinc-200 text-zinc-900" : "bg-zinc-800 text-white"
              }`}
            >
              {initial}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-xs font-semibold truncate leading-tight">
              {displayName}
            </p>
            <p className="text-[10px] font-mono opacity-65 truncate leading-tight">
              @{username}
            </p>
          </div>
        </div>

        <span
          style={{ borderColor: accent, color: pillTextColor }}
          className="px-2 py-0.5 rounded-full border text-[9px] font-mono uppercase tracking-wider shrink-0"
        >
          @{username}
        </span>
      </div>
    </div>
  );
}
