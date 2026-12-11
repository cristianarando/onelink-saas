"use client";

import React, { useState } from "react";
import { ArrowUpRight, Lock, ShieldAlert } from "lucide-react";
import { hexToRgba, suggestAccessibleTextColor } from "@/lib/theme-engine";

export interface BlurredGatedTeaserProps {
  title: string;
  thumbnailUrl?: string | null;
  isPasswordProtected?: boolean;
  isAgeRestricted?: boolean;
  accentColor?: string | null;
  pageBgColor?: string;
  isPageLight?: boolean;
  onUnlockClick: () => void;
}

export function BlurredGatedTeaser({
  title,
  thumbnailUrl,
  isPasswordProtected = false,
  isAgeRestricted = false,
  accentColor = "#10b981",
  pageBgColor = "#09090b",
  isPageLight = false,
  onUnlockClick,
}: BlurredGatedTeaserProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const accent = accentColor?.trim() || "#10b981";
  const accentContrast = suggestAccessibleTextColor(accent, pageBgColor);
  const tintPrimary =
    hexToRgba(accent, 0.36) || "rgba(16, 185, 129, 0.36)";
  const hasImage = Boolean(
    thumbnailUrl && !thumbnailUrl.startsWith("icon:") && !imgFailed
  );

  return (
    <div
      style={{
        borderLeft: `3px solid ${accent}`,
        borderTop: isPageLight
          ? "1px solid rgba(15,23,42,0.16)"
          : "1px solid rgba(255,255,255,0.14)",
        borderRight: isPageLight
          ? "1px solid rgba(15,23,42,0.16)"
          : "1px solid rgba(255,255,255,0.14)",
        borderBottom: isPageLight
          ? "1px solid rgba(15,23,42,0.16)"
          : "1px solid rgba(255,255,255,0.14)",
      }}
      className="relative w-full overflow-hidden rounded-sm p-4 shadow-md"
    >
      {/* Blurred Teaser Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        {hasImage && thumbnailUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={thumbnailUrl}
            alt=""
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover scale-110 blur-[14px] opacity-65"
          />
        ) : (
          <div
            className="w-full h-full scale-110 blur-[14px]"
            style={{
              backgroundImage: `radial-gradient(ellipse 80% 75% at 22% 20%, ${tintPrimary}, transparent 68%)`,
            }}
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: isPageLight
              ? "linear-gradient(135deg, rgba(255,255,255,0.72), rgba(241,245,249,0.88))"
              : "linear-gradient(135deg, rgba(9,9,11,0.58), rgba(9,9,11,0.82))",
          }}
        />
      </div>

      <div className="relative z-10 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap mb-1">
            {isPasswordProtected && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-purple-500/20 border border-purple-400/35 text-purple-200 text-[10px] font-mono font-bold uppercase tracking-wider">
                <Lock className="w-2.5 h-2.5" />
                PIN Vault
              </span>
            )}
            {isAgeRestricted && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-rose-500/20 border border-rose-400/35 text-rose-200 text-[10px] font-mono font-bold uppercase tracking-wider">
                <ShieldAlert className="w-2.5 h-2.5" />
                18+ Teaser
              </span>
            )}
          </div>
          <p
            className={`text-sm md:text-base font-semibold truncate ${
              isPageLight ? "text-zinc-950" : "text-white"
            }`}
          >
            {title}
          </p>
          <p
            className={`text-[11px] font-mono mt-0.5 ${
              isPageLight ? "text-zinc-600" : "text-zinc-400"
            }`}
          >
            Gated destination · Click to verify
          </p>
        </div>

        <button
          type="button"
          onClick={onUnlockClick}
          style={{
            backgroundColor: accent,
            color: accentContrast,
            transform: "skewX(-6deg)",
          }}
          className="shrink-0 inline-flex items-center gap-1 px-3 py-2 rounded-sm text-xs font-extrabold uppercase tracking-wider shadow-sm transition hover:brightness-110 cursor-pointer"
        >
          <span
            className="inline-flex items-center gap-1"
            style={{ transform: "skewX(6deg)" }}
          >
            <span>Unlock</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </span>
        </button>
      </div>
    </div>
  );
}
