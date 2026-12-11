"use client";

import React from "react";
import { ChevronRight, Clock, Sparkles } from "lucide-react";
import { renderLinkIcon } from "@/components/studio/IconHelper";
import {
  getThemeAccentPillStyle,
  getThemeSpotlightShadow,
  suggestAccessibleTextColor,
} from "@/lib/theme-engine";
import { useScrollCenterActivation } from "./useScrollCenterActivation";

function formatSlashMeta(url: string | null, fallbackLabel: string): string {
  if (!url) return fallbackLabel;
  const trimmed = url.trim();
  if (!trimmed || trimmed === "#") return fallbackLabel;
  try {
    const normalized = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const parsed = new URL(normalized);
    return parsed.hostname.replace(/^www\./, "") || fallbackLabel;
  } catch {
    return fallbackLabel;
  }
}

function detectAutoMetaBadge(
  url: string | null,
  badge?: string | null
): string | null {
  if (badge && badge.trim().length > 0) {
    return badge.trim();
  }
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed || trimmed === "#") return null;
  try {
    const normalized = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const parsed = new URL(normalized);
    if (parsed.pathname.toLowerCase().endsWith(".pdf")) {
      return "PDF";
    }
  } catch {
    // Ignore invalid URLs
  }
  return null;
}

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
  compact?: boolean;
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
  compact = false,
  scrollAutoActivate = false,
  targetBlank = true,
  actionLabel = "Open",
  onClick,
}: KineticSlashCardProps) {
  const { ref, isCenterActive } =
    useScrollCenterActivation<HTMLAnchorElement>(scrollAutoActivate);

  const accent = accentColor?.trim() || "#10b981";
  const accentContrast = suggestAccessibleTextColor(accent);
  const accentPillStyle = getThemeAccentPillStyle(
    accent,
    isEffectiveBtnLight,
    textColor
  );
  const effectiveBadge = detectAutoMetaBadge(url, badge);

  if (compact && !isFeatured) {
    const compactBorder = isEffectiveBtnLight
      ? "1px solid rgba(15, 23, 42, 0.14)"
      : "1px solid rgba(255, 255, 255, 0.12)";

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
            borderLeft: compactBorder,
            "--ol-kinetic-accent": accent,
            "--ol-kinetic-contrast": accentContrast,
          } as React.CSSProperties
        }
        className="ol-kinetic-compact-card group relative flex items-center justify-between w-full min-h-12 pl-4 pr-3.5 py-2 overflow-hidden scroll-mt-16 transition-colors duration-150 hover:brightness-110"
      >
        <span
          aria-hidden="true"
          className="ol-kinetic-compact-rail pointer-events-none absolute inset-y-0 left-0 w-1.5 -ml-0.5"
          style={{ backgroundColor: accent }}
        />

        <div className="flex items-center gap-2.5 min-w-0 pr-2">
          {thumbnailUrl && !thumbnailUrl.startsWith("icon:") ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={thumbnailUrl}
              alt=""
              className="w-7 h-7 rounded-sm object-cover shrink-0 border border-white/15"
            />
          ) : (
            <div
              className={`w-7 h-7 rounded-sm flex items-center justify-center text-current opacity-85 shrink-0 ${
                isEffectiveBtnLight ? "bg-black/8" : "bg-white/10"
              }`}
            >
              {renderLinkIcon(thumbnailUrl || null, url, "w-3.5 h-3.5")}
            </div>
          )}
          <span
            className="text-sm md:text-[15px] font-semibold leading-snug line-clamp-2 tracking-tight"
            style={{ color: textColor }}
          >
            {title}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {countdownLabel && (
            <span
              style={accentPillStyle}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm border text-[10px] font-mono font-semibold"
            >
              <Clock className="w-2.5 h-2.5" />
              <span>{countdownLabel}</span>
            </span>
          )}
          {effectiveBadge && (
            <span
              style={accentPillStyle}
              className="px-1.5 py-0.5 rounded-sm border text-[10px] font-mono font-bold uppercase tracking-wider"
            >
              {effectiveBadge}
            </span>
          )}
          <ChevronRight
            className="w-4 h-4 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all"
            style={{ color: textColor }}
          />
        </div>
      </a>
    );
  }

  const slashMeta = formatSlashMeta(
    url,
    actionLabel === "Explore Hub" ? "micro-landing hub" : "direct destination"
  );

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
          ...(isFeatured
            ? {
                boxShadow: getThemeSpotlightShadow(accent),
              }
            : {}),
        } as React.CSSProperties
      }
      className="ol-kinetic-card group relative flex flex-col mx-1.5 w-[calc(100%-0.75rem)] overflow-hidden scroll-mt-16 transition-transform duration-150 hover:-translate-y-0.5"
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
            className="text-sm md:text-base font-semibold leading-snug line-clamp-2 tracking-tight"
            style={{ color: textColor }}
          >
            {title}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isFeatured && (
            <span
              style={accentPillStyle}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border text-[10px] font-mono font-bold uppercase tracking-wider"
            >
              <Sparkles className="w-2.5 h-2.5" />
              <span>Spotlight</span>
            </span>
          )}
          {countdownLabel && (
            <span
              style={accentPillStyle}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border text-[10px] font-mono font-semibold"
            >
              <Clock className="w-2.5 h-2.5" />
              <span>{countdownLabel}</span>
            </span>
          )}
          {effectiveBadge && (
            <span
              style={accentPillStyle}
              className="px-2 py-0.5 rounded-sm border text-[10px] font-mono font-bold uppercase tracking-wider"
            >
              {effectiveBadge}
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
          <span className="truncate font-semibold">{slashMeta}</span>
          <span className="inline-flex items-center gap-1 shrink-0">
            <span>{actionLabel}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>
    </a>
  );
}
