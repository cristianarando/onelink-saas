"use client";

import React from "react";
import { Check, Sparkles } from "lucide-react";
import type {
  BgPattern,
  CardSurfaceStyle,
  HeroStyle,
  ParticleEffect,
  ProfileLayoutMode,
  SocialChipsStyle,
  TitleEffect,
} from "@repo/shared";
import { isLightColor } from "@/lib/theme-contrast";
import {
  getSubstrateBackgroundLayers,
  getSurfaceButtonStyle,
} from "@/lib/theme-engine";

export interface ThemePreset {
  id: string;
  name: string;
  bgType: "SOLID" | "GRADIENT" | "IMAGE";
  bgValue: string;
  bgPattern?: BgPattern;
  cardStyle?: CardSurfaceStyle;
  accentColor?: string;
  particleEffect?: ParticleEffect;
  titleEffect?: TitleEffect;
  heroStyle?: HeroStyle;
  heroBannerUrl?: string | null;
  socialStyle?: SocialChipsStyle;
  scrollAutoActivate?: boolean;
  stickyMobileBar?: boolean;
  layoutMode?: ProfileLayoutMode;
  btnStyle: "FILLED" | "OUTLINE" | "SHADOW" | "ROUNDED" | "GLASS";
  btnColor: string;
  btnTextColor: string;
  textColor: string;
  btnRadius: number;
  fontFamily: string;
  isDefault?: boolean;
  isPro?: boolean;
  isCustom?: boolean;
}

interface ThemePresetCardProps {
  preset: ThemePreset;
  isSelected: boolean;
  onSelect: (preset: ThemePreset) => void;
}

export function ThemePresetCard({
  preset,
  isSelected,
  onSelect,
}: ThemePresetCardProps) {
  const isLight = preset.bgType === "IMAGE" ? false : isLightColor(preset.bgValue);

  const bgLayers = getSubstrateBackgroundLayers({
    bgType: preset.bgType,
    bgValue: preset.bgValue,
    bgPattern: preset.bgPattern,
    accentColor: preset.accentColor,
    btnColor: preset.btnColor,
  });

  const buttonSurface = getSurfaceButtonStyle({
    bgType: preset.bgType,
    bgValue: preset.bgValue,
    cardStyle: preset.cardStyle,
    accentColor: preset.accentColor,
    btnStyle: preset.btnStyle,
    btnColor: preset.btnColor,
    btnTextColor: preset.btnTextColor,
    btnRadius: preset.btnRadius,
  });

  const getMiniPillStyle = (widthClass: string): React.CSSProperties => ({
    ...buttonSurface.style,
    borderRadius: `${Math.min(preset.btnRadius, 9999)}px`,
    opacity: widthClass === "full" ? 0.95 : 0.78,
    boxShadow:
      preset.cardStyle === "NEO_BRUTALIST" || preset.btnStyle === "SHADOW"
        ? `2px 2px 0px ${isLight ? "#09090b" : preset.accentColor || "#fafafa"}`
        : buttonSurface.style.boxShadow,
    transform: preset.cardStyle === "KINETIC_SLASH" ? "skewX(-6deg)" : undefined,
  });

  return (
    <button
      type="button"
      onClick={() => onSelect(preset)}
      className={`tactile-card relative overflow-hidden p-3.5 rounded-xl flex flex-col justify-between h-36 text-left transition-all cursor-pointer select-none ${
        isSelected
          ? isLight
            ? "ring-2 ring-zinc-950 border-2 border-zinc-950 shadow-xl"
            : "ring-2 ring-white border-2 border-white shadow-xl"
          : isLight
            ? "border border-zinc-300 hover:border-zinc-500 shadow-xs"
            : "border border-zinc-800 hover:border-zinc-600 bg-zinc-900/60"
      }`}
      style={bgLayers.containerStyle}
    >
      {/* Procedural & Wallpaper Layers */}
      {(bgLayers.wallpaperStyle || bgLayers.scrimStyle || bgLayers.patternStyle) && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none overflow-hidden z-0"
        >
          {bgLayers.wallpaperStyle && (
            <div className="absolute inset-0" style={bgLayers.wallpaperStyle} />
          )}
          {bgLayers.scrimStyle && (
            <div className="absolute inset-0" style={bgLayers.scrimStyle} />
          )}
          {bgLayers.patternStyle && (
            <div className="absolute inset-0" style={bgLayers.patternStyle} />
          )}
        </div>
      )}

      <div className="relative z-10 w-full h-full flex flex-col justify-between">
        {/* Top Bar with Selection Dot & Badges */}
        <div className="flex justify-between items-start gap-1 w-full">
          <div
            className={`w-4 h-4 rounded-full flex items-center justify-center transition-all shrink-0 ${
              isSelected
                ? isLight
                  ? "bg-zinc-950 text-white"
                  : "bg-white text-zinc-950"
                : isLight
                  ? "border border-zinc-400 bg-white/70"
                  : "border border-zinc-600 bg-black/40"
            }`}
          >
            {isSelected && <Check className="w-2.5 h-2.5 stroke-3" />}
          </div>
          <div className="flex items-center gap-1 flex-wrap justify-end">
            {preset.isPro && (
              <span
                className={`inline-flex items-center gap-0.5 text-[9px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded-full font-bold ${
                  isLight
                    ? "bg-amber-500/15 text-amber-900 border border-amber-600/30"
                    : "bg-amber-400/20 text-amber-300 border border-amber-400/30"
                }`}
              >
                <Sparkles className="w-2.5 h-2.5" />
                PRO
              </span>
            )}
            {isSelected && (
              <span
                className={`text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded-full ${
                  isLight
                    ? "text-zinc-950 bg-black/10 border border-black/15 font-bold"
                    : "text-white bg-black/60 border border-white/20"
                }`}
              >
                Active
              </span>
            )}
          </div>
        </div>

        {/* Miniature mock link pills */}
        <div className="space-y-1.5 w-full my-auto">
          <div
            className="w-full h-2.5 transition-all shadow-xs"
            style={getMiniPillStyle("full")}
          />
          <div
            className="w-3/4 h-2.5 transition-all shadow-xs"
            style={getMiniPillStyle("partial")}
          />
        </div>

        {/* Footer Title */}
        <div
          className={`flex items-center justify-between pt-2 border-t w-full ${
            isLight ? "border-black/10" : "border-white/10"
          }`}
        >
          <span
            className="text-xs font-semibold truncate"
            style={{ color: preset.textColor }}
          >
            {preset.name}
          </span>
        </div>
      </div>
    </button>
  );
}
