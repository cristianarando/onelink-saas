"use client";

import React from "react";
import { ChevronRight, Clock, Sparkles } from "lucide-react";
import { renderLinkIcon } from "@/components/studio/IconHelper";
import { suggestAccessibleTextColor } from "@/lib/theme-engine";
import { useScrollCenterActivation } from "./useScrollCenterActivation";

export interface KineticSlashCardProps {
  title: string;
  url: string | null;
  href: string;
  thumbnailUrl?: string | null;
  badge?: string | null;
  isFeatured?: boolean;
  countdownLabel?: string | null;
  accentColor?: string | null;
  surfaceStyle: React.CSSProperties;
  textColor: string;
  isEffectiveBtnLight: boolean;
  cardIndex?: number;
  scrollAutoActivate?: boolean;
  targetBlank?: boolean;
  actionLabel?: string;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}

export function KineticSlashCard({
  title,
  url,
  href,
  thumbnailUrl,
  badge,
  isFeatured = false,
  countdownLabel,
  accentColor = "#10b981",
  surfaceStyle,
  textColor,
  isEffectiveBtnLight,
  cardIndex = 0,
  scrollAutoActivate = false,
  targetBlank = true,
  actionLabel = "Open",
  onClick,
}: KineticSlashCardProps) {
  const { ref, isCenterActive } =
    useScrollCenterActivation<HTMLAnchorElement>(scrollAutoActivate);

  const accent = accentColor?.trim() || "#10b981";
  const accentContrast = suggestAccessibleTextColor(accent);
  const staggerClass = cardIndex % 2 === 1 ? "ml-2 sm:ml-3.5" : "";

  return (
    <a
      ref={ref}
      href={href}
      target={targetBlank ? "_blank" : undefined}
      rel={targetBlank ? "noopener noreferrer" : undefined}
      onClick={onClick}
      data-kinetic-active={isCenterActive ? "true" : undefined}
      style={
        {
          ...surfaceStyle,
          transform: "skewX(-6deg)",
          "--ol-kinetic-accent": accent,
          "--ol-kinetic-contrast": accentContrast,
        } as React.CSSProperties
      }
      className={`ol-kinetic-card group relative flex flex-col w-full overflow-hidden transition-transform duration-150 hover:-translate-y-0.5 ${staggerClass} ${
        isFeatured ? "ring-2 ring-amber-400/80" : ""
      }`}
    >
      <div
        className="flex items-center justify-between w-full px-4 py-3"
        style={{ transform: "skewX(6deg)" }}
      >
        <div className="flex items-center gap-3 min-w-0 pr-2">
          {thumbnailUrl && !thumbnailUrl.startsWith("icon:") ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={thumbnailUrl}
              alt=""
              className="w-9 h-9 rounded-sm object-cover shrink-0 border border-white/15"
            />
          ) : (
            <div
              className={`w-8 h-8 rounded-sm flex items-center justify-center text-current opacity-85 shrink-0 ${
                isEffectiveBtnLight ? "bg-black/8" : "bg-white/10"
              }`}
            >
              {renderLinkIcon(thumbnailUrl || null, url, "w-4 h-4")}
            </div>
          )}
          <span
            className="text-sm md:text-base font-semibold truncate tracking-tight"
            style={{ color: textColor }}
          >
            {title}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isFeatured && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[10px] font-mono font-bold uppercase tracking-wider">
              <Sparkles className="w-2.5 h-2.5" />
              <span>Spotlight</span>
            </span>
          )}
          {countdownLabel && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-blue-500/20 border border-blue-400/30 text-blue-200 text-[10px] font-mono font-semibold">
              <Clock className="w-2.5 h-2.5" />
              <span>{countdownLabel}</span>
            </span>
          )}
          {badge && (
            <span
              className={`px-2 py-0.5 rounded-sm text-[10px] font-mono font-bold uppercase tracking-wider ${
                isEffectiveBtnLight
                  ? "bg-black/10 border border-black/15 text-zinc-950"
                  : "bg-white/15 border border-white/20 text-white"
              }`}
            >
              {badge}
            </span>
          )}
        </div>
      </div>

      {/* Bottom independent solid wipe bar */}
      <div
        className={`ol-kinetic-slash-bar relative w-full overflow-hidden border-t px-4 py-1.5 ${
          isEffectiveBtnLight ? "border-black/10 bg-black/5" : "border-white/10 bg-white/[0.03]"
        }`}
      >
        <div
          className="ol-kinetic-slash-bar-label relative z-10 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider"
          style={{ transform: "skewX(6deg)" }}
        >
          <span className="truncate font-semibold">{title}</span>
          <span className="inline-flex items-center gap-1 shrink-0">
            <span>{actionLabel}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>
    </a>
  );
}
