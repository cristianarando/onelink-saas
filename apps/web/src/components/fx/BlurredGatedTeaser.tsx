"use client";

import React, { useState } from "react";
import type { TeaserTint } from "@repo/shared";
import { ArrowUpRight, Lock, ShieldAlert } from "lucide-react";
import { hexToRgba, suggestAccessibleTextColor } from "@/lib/theme-engine";

export interface BlurredGatedTeaserProps {
  title: string;
  thumbnailUrl?: string | null;
  isPasswordProtected?: boolean;
  isAgeRestricted?: boolean;
  accentColor?: string | null;
  tint?: TeaserTint;
  kineticMode?: boolean;
  pageBgColor?: string;
  isPageLight?: boolean;
  onUnlockClick: () => void;
}

const TEASER_TINT_HEX: Record<Exclude<TeaserTint, "accent" | "neutral">, string> = {
  ember: "#f97316",
  crimson: "#e11d48",
  cyan: "#06b6d4",
  emerald: "#10b981",
};

export function BlurredGatedTeaser({
  title,
  thumbnailUrl,
  isPasswordProtected = false,
  isAgeRestricted = false,
  accentColor = "#10b981",
  tint = "accent",
  kineticMode = true,
  pageBgColor = "#09090b",
  isPageLight = false,
  onUnlockClick,
}: BlurredGatedTeaserProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const primaryHex =
    tint === "accent"
      ? accentColor?.trim() || "#10b981"
      : tint === "neutral"
        ? isPageLight
          ? "#334155"
          : "#e4e4e7"
        : TEASER_TINT_HEX[tint] ?? "#10b981";

  const buttonTextColor = suggestAccessibleTextColor(primaryHex, pageBgColor);
  const tintPrimary =
    tint === "neutral"
      ? isPageLight
        ? "rgba(100, 116, 139, 0.24)"
        : "rgba(161, 161, 170, 0.24)"
      : hexToRgba(primaryHex, 0.38) || "rgba(16, 185, 129, 0.38)";
  const tintSecondary =
    tint === "neutral"
      ? isPageLight
        ? "rgba(15, 23, 42, 0.14)"
        : "rgba(255, 255, 255, 0.12)"
      : hexToRgba(primaryHex, 0.18) || "rgba(16, 185, 129, 0.18)";
  const hasImage = Boolean(
    thumbnailUrl && !thumbnailUrl.startsWith("icon:") && !imgFailed
  );

  const subtleBorder = isPageLight
    ? "1px solid rgba(15,23,42,0.16)"
    : "1px solid rgba(255,255,255,0.14)";

  return (
    <div
      style={{
        borderLeft: kineticMode
          ? `3px solid ${primaryHex}`
          : `1px solid ${hexToRgba(primaryHex, 0.45) || "rgba(16,185,129,0.45)"}`,
        borderTop: subtleBorder,
        borderRight: subtleBorder,
        borderBottom: subtleBorder,
      }}
      className={`relative w-full overflow-hidden p-4 shadow-md ${
        kineticMode ? "rounded-sm" : "rounded-2xl"
      }`}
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
              backgroundImage: `radial-gradient(ellipse 80% 75% at 22% 20%, ${tintPrimary}, transparent 68%), radial-gradient(circle at 86% 82%, ${tintSecondary}, transparent 62%)`,
            }}
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: isPageLight
              ? "linear-gradient(135deg, rgba(255,255,255,0.72), rgba(241,245,249,0.88))"
              : "linear-gradient(135deg, rgba(9,9,11,0.56), rgba(9,9,11,0.84))",
          }}
        />
      </div>

      <div className="relative z-10 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap mb-1">
            {isPasswordProtected && (
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border text-[10px] font-mono font-bold uppercase tracking-wider ${
                  isPageLight
                    ? "bg-purple-500/15 border-purple-500/35 text-purple-800"
                    : "bg-purple-500/20 border-purple-400/35 text-purple-200"
                }`}
              >
                <Lock className="w-2.5 h-2.5" />
                PIN Vault
              </span>
            )}
            {isAgeRestricted && (
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border text-[10px] font-mono font-bold uppercase tracking-wider ${
                  isPageLight
                    ? "bg-rose-500/15 border-rose-500/35 text-rose-800"
                    : "bg-rose-500/20 border-rose-400/35 text-rose-200"
                }`}
              >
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
            backgroundColor: primaryHex,
            color: buttonTextColor,
            transform: kineticMode ? "skewX(-6deg)" : undefined,
          }}
          className={`shrink-0 inline-flex items-center gap-1 px-3 py-2 text-xs font-extrabold uppercase tracking-wider shadow-sm transition hover:brightness-110 cursor-pointer ${
            kineticMode ? "rounded-sm" : "rounded-xl"
          }`}
        >
          <span
            className="inline-flex items-center gap-1"
            style={{ transform: kineticMode ? "skewX(6deg)" : undefined }}
          >
            <span>Unlock</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </span>
        </button>
      </div>
    </div>
  );
}
