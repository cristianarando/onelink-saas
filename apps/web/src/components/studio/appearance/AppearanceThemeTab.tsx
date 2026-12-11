"use client";

import React, { useMemo, useState } from "react";
import { Check, Contrast, Image as ImageIcon, Layers, Palette } from "lucide-react";
import type { BgPattern, HeroArtworkId } from "@repo/shared";
import { HeroArtworkBanner } from "@/components/profile/HeroArtworkBanner";
import { HERO_ARTWORK_OPTIONS } from "@/lib/hero-artworks";
import { getSubstrateBackgroundLayers, isLightColor } from "@/lib/theme-engine";
import { ColorControlField } from "./ColorControlField";
import { ThemePreset, ThemePresetCard } from "./ThemePresetCard";

export interface SubstratePatternOption {
  id: BgPattern;
  label: string;
  description: string;
  isPro: boolean;
}

export interface WallpaperPresetOption {
  id: string;
  label: string;
  url: string;
}

export const STUDIO_ACCENT_SWATCHES = [
  "#fafafa",
  "#d4d4d8",
  "#71717a",
  "#e8763a",
  "#10b981",
  "#38bdf8",
  "#8b5cf6",
  "#f43f5e",
  "#f59e0b",
  "#3b82f6",
] as const;

const THEME_CATEGORY_FILTERS = [
  { id: "ALL", label: "All" },
  { id: "DARK", label: "Dark" },
  { id: "LIGHT", label: "Light" },
  { id: "KINETIC", label: "Kinetic" },
  { id: "MINIMAL", label: "Minimal" },
] as const;

type ThemeFilterId = (typeof THEME_CATEGORY_FILTERS)[number]["id"];

export interface AppearanceThemeTabProps {
  presets: ThemePreset[];
  selectedThemeId: string;
  isCustomMode: boolean;
  bgType: "SOLID" | "GRADIENT" | "IMAGE";
  bgValue: string;
  bgPattern: BgPattern;
  bgScrimOpacity: number;
  bgBlur: number;
  textColor: string;
  accentColor: string;
  btnColor: string;
  heroArtwork: HeroArtworkId;
  isProOrHigher: boolean;
  substratePatterns: readonly SubstratePatternOption[];
  wallpaperPresets: readonly WallpaperPresetOption[];
  onSelectPreset: (preset: ThemePreset) => void;
  onApplyMonochromeNoir: () => void;
  onChangeBgType: (type: "SOLID" | "GRADIENT" | "IMAGE") => void;
  onChangeBgValue: (val: string, type: "SOLID" | "GRADIENT" | "IMAGE") => void;
  onChangeBgPattern: (pat: BgPattern) => void;
  onChangeBgScrimOpacity: (val: number) => void;
  onChangeBgBlur: (val: number) => void;
  onChangeTextColor: (val: string) => void;
  onChangeAccentColor: (val: string) => void;
  onChangeHeroArtwork: (id: HeroArtworkId) => void;
}

export function AppearanceThemeTab({
  presets,
  selectedThemeId,
  isCustomMode,
  bgType,
  bgValue,
  bgPattern,
  bgScrimOpacity,
  bgBlur,
  textColor,
  accentColor,
  btnColor,
  heroArtwork,
  isProOrHigher,
  substratePatterns,
  wallpaperPresets,
  onSelectPreset,
  onApplyMonochromeNoir,
  onChangeBgType,
  onChangeBgValue,
  onChangeBgPattern,
  onChangeBgScrimOpacity,
  onChangeBgBlur,
  onChangeTextColor,
  onChangeAccentColor,
  onChangeHeroArtwork,
}: AppearanceThemeTabProps) {
  const [filter, setFilter] = useState<ThemeFilterId>("ALL");

  const filteredPresets = useMemo(() => {
    if (filter === "ALL") return presets;
    if (filter === "KINETIC") {
      return presets.filter((p) => p.cardStyle === "KINETIC_SLASH");
    }
    if (filter === "LIGHT") {
      return presets.filter(
        (p) => p.bgType !== "IMAGE" && isLightColor(p.bgValue)
      );
    }
    if (filter === "MINIMAL") {
      return presets.filter(
        (p) =>
          (p.bgPattern ?? "MINIMAL") === "MINIMAL" &&
          (p.cardStyle ?? "DEFAULT") === "DEFAULT"
      );
    }
    return presets.filter(
      (p) => p.bgType === "IMAGE" || !isLightColor(p.bgValue)
    );
  }, [presets, filter]);

  const isLightSurface = bgType !== "IMAGE" && isLightColor(bgValue);

  return (
    <div className="space-y-6">
      {/* 1. Curated Themes with Category Filter */}
      <section className="space-y-4 bg-zinc-900/60 rounded-2xl p-5 sm:p-6 border border-white/5 select-none">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 pb-3.5">
          <div className="flex items-center space-x-2">
            <Palette className="w-4 h-4 text-white" />
            <h2 className="text-base font-semibold text-white tracking-tight">
              Curated Starter Themes
            </h2>
          </div>

          <div className="flex items-center flex-wrap gap-1.5">
            {THEME_CATEGORY_FILTERS.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setFilter(cat.id)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition cursor-pointer ${
                  filter === cat.id
                    ? "bg-white text-zinc-950 font-semibold"
                    : "bg-zinc-950/70 border border-white/10 text-zinc-400 hover:text-white"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {filteredPresets.map((preset) => (
            <ThemePresetCard
              key={preset.id}
              preset={preset}
              isSelected={!isCustomMode && selectedThemeId === preset.id}
              onSelect={onSelectPreset}
            />
          ))}
        </div>
      </section>

      {/* 2. Always-Open Canvas & Palette Customizer */}
      <section className="space-y-5 bg-zinc-900/60 rounded-2xl p-5 sm:p-6 border border-white/5 select-none">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 pb-3.5">
          <div>
            <h2 className="text-base font-semibold text-white tracking-tight">
              Canvas &amp; Color Palette
            </h2>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Customize any background, text, or accent color freely — works with every preset
            </p>
          </div>
          <button
            type="button"
            onClick={onApplyMonochromeNoir}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-950 border border-white/20 hover:border-white text-xs font-medium text-white transition cursor-pointer"
            title="Apply crisp black-and-white monochrome palette"
          >
            <Contrast className="w-3.5 h-3.5" />
            <span>Monochrome Noir</span>
          </button>
        </div>

        {/* Background Mode Selector */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-mono uppercase text-zinc-400">
            Background Mode
          </span>
          <div className="flex items-center space-x-1.5 text-xs">
            {(
              [
                { id: "SOLID", label: "Solid Color" },
                { id: "GRADIENT", label: "Gradient" },
                { id: "IMAGE", label: "Image URL" },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => {
                  onChangeBgType(mode.id);
                  if (mode.id === "SOLID" && !bgValue.startsWith("#")) {
                    onChangeBgValue("#09090b", "SOLID");
                  } else if (
                    mode.id === "GRADIENT" &&
                    !bgValue.includes("gradient")
                  ) {
                    onChangeBgValue(
                      "linear-gradient(135deg, #18181b 0%, #09090b 100%)",
                      "GRADIENT"
                    );
                  } else if (mode.id === "IMAGE") {
                    onChangeTextColor("#fafafa");
                    if (!bgValue.startsWith("http") && wallpaperPresets[0]) {
                      onChangeBgValue(wallpaperPresets[0].url, "IMAGE");
                    }
                  }
                }}
                className={`px-3 py-1 rounded-full cursor-pointer transition-colors ${
                  bgType === mode.id
                    ? "bg-white text-black font-semibold"
                    : "bg-zinc-950 border border-white/10 text-zinc-300 hover:text-white"
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>

        {bgType === "IMAGE" ? (
          <div className="space-y-3">
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {wallpaperPresets.map((wp) => (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() => {
                    onChangeBgType("IMAGE");
                    onChangeBgValue(wp.url, "IMAGE");
                    onChangeTextColor("#fafafa");
                  }}
                  className={`relative h-14 rounded-lg overflow-hidden border transition-all cursor-pointer group ${
                    bgValue === wp.url
                      ? "border-white ring-2 ring-white/40"
                      : "border-white/10 hover:border-zinc-500"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={wp.url}
                    alt={wp.label}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                  <span className="absolute inset-x-0 bottom-0 bg-black/70 px-1 py-0.5 text-[9px] font-mono text-white truncate">
                    {wp.label}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="text-xs font-mono text-zinc-400 shrink-0">
                Wallpaper URL:
              </label>
              <input
                type="url"
                value={bgValue}
                placeholder="https://images.unsplash.com/..."
                onChange={(e) => onChangeBgValue(e.target.value, "IMAGE")}
                className="flex-1 min-w-44 px-3 py-1.5 rounded-lg bg-zinc-950 border border-white/10 text-xs font-mono text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="uppercase text-zinc-400">Wallpaper Scrim</span>
                  <span className="text-white">{bgScrimOpacity}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={95}
                  value={bgScrimOpacity}
                  onChange={(e) => onChangeBgScrimOpacity(Number(e.target.value))}
                  className="w-full accent-white cursor-pointer"
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="uppercase text-zinc-400">Backdrop Blur</span>
                  <span className="text-white">{bgBlur}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={24}
                  value={bgBlur}
                  onChange={(e) => onChangeBgBlur(Number(e.target.value))}
                  className="w-full accent-white cursor-pointer"
                />
              </div>
            </div>
          </div>
        ) : bgType === "GRADIENT" ? (
          <div className="space-y-2">
            <label className="text-xs font-mono uppercase text-zinc-400">
              CSS Gradient Expression
            </label>
            <input
              type="text"
              value={bgValue}
              placeholder="linear-gradient(135deg, #18181b 0%, #09090b 100%)"
              onChange={(e) => onChangeBgValue(e.target.value, "GRADIENT")}
              className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-white/10 text-xs font-mono text-white"
            />
          </div>
        ) : (
          <ColorControlField
            label="Page Background Color"
            value={bgValue}
            fallbackHex="#09090b"
            swatches={["#09090b", "#121215", "#18181b", "#fafafa", "#f4f4f5", "#0f172a"]}
            onChange={(hex) => onChangeBgValue(hex, "SOLID")}
          />
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-3 border-t border-white/5">
          <ColorControlField
            label="Page Heading & Bio Text"
            value={textColor}
            fallbackHex="#fafafa"
            quickToggles={[
              { label: "Light (#fafafa)", value: "#fafafa" },
              { label: "Dark (#09090b)", value: "#09090b" },
            ]}
            onChange={onChangeTextColor}
          />

          <ColorControlField
            label="Brand, Kinetic & Substrate Accent"
            hint="Drives FX, borders & highlights"
            value={accentColor}
            fallbackHex="#10b981"
            swatches={STUDIO_ACCENT_SWATCHES}
            onChange={onChangeAccentColor}
          />
        </div>
      </section>

      {/* 3. Procedural Substrate & SVG Header */}
      <section className="space-y-5 bg-zinc-900/60 rounded-2xl p-5 sm:p-6 border border-white/5 select-none">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 pb-3.5">
          <div className="flex items-center space-x-2">
            <Layers className="w-4 h-4 text-white" />
            <h2 className="text-base font-semibold text-white tracking-tight">
              Background Substrates &amp; Vector Banner
            </h2>
          </div>
          <span className="text-[11px] font-mono uppercase text-zinc-400">
            {isProOrHigher ? "PRO STUDIO UNLOCKED" : "PURE CSS & SVG"}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {substratePatterns.map((pat) => {
            const isSelected = bgPattern === pat.id;
            const swatchLayers = getSubstrateBackgroundLayers({
              bgType,
              bgValue,
              bgPattern: pat.id,
              accentColor,
              btnColor,
            });
            return (
              <button
                key={pat.id}
                type="button"
                onClick={() => onChangeBgPattern(pat.id)}
                className={`tactile-card relative overflow-hidden rounded-xl p-2.5 text-left transition-all cursor-pointer border flex flex-col justify-between h-24 ${
                  isSelected
                    ? "border-white ring-2 ring-white/40"
                    : "border-white/10 hover:border-zinc-500"
                }`}
                style={swatchLayers.containerStyle}
              >
                {swatchLayers.patternStyle && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none"
                    style={swatchLayers.patternStyle}
                  />
                )}
                <div className="relative z-10 flex items-center justify-between">
                  {pat.isPro && !isProOrHigher ? (
                    <span className="px-1.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/30 text-amber-300 text-[9px] font-mono uppercase font-bold">
                      PRO
                    </span>
                  ) : (
                    <span />
                  )}
                  {isSelected && (
                    <span className="w-4 h-4 rounded-full bg-white text-zinc-950 flex items-center justify-center">
                      <Check className="w-2.5 h-2.5 stroke-3" />
                    </span>
                  )}
                </div>
                <div className="relative z-10 bg-black/55 backdrop-blur-xs rounded-lg px-2 py-1 border border-white/10">
                  <p className="text-[11px] font-semibold text-white truncate">
                    {pat.label}
                  </p>
                  <p className="text-[9px] text-zinc-400 truncate">
                    {pat.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="space-y-2.5 pt-2 border-t border-white/5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-mono uppercase text-zinc-400 flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-zinc-400" />
              <span>Reactive Header Vector Banner</span>
            </label>
            <span className="text-[10px] font-mono text-zinc-500">
              Adapts live to theme accent &amp; surface
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {HERO_ARTWORK_OPTIONS.map((opt) => {
              const isSelected = heroArtwork === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeHeroArtwork(opt.id)}
                  className={`tactile-card rounded-xl p-2.5 border text-left transition-all cursor-pointer flex flex-col gap-2 ${
                    isSelected
                      ? "bg-zinc-800/90 border-white ring-2 ring-white/40"
                      : "bg-zinc-950/60 border-white/10 hover:border-zinc-500"
                  }`}
                >
                  {opt.id === "none" ? (
                    <div className="w-full h-11 rounded-lg border border-dashed border-white/15 bg-zinc-900/70 flex items-center justify-center text-[10px] font-mono text-zinc-500">
                      Clean Avatar Only
                    </div>
                  ) : (
                    <HeroArtworkBanner
                      compact
                      uid={`thumb-${opt.id}`}
                      artworkId={opt.id}
                      accentColor={accentColor}
                      secondaryColor={textColor}
                      isLight={isLightSurface}
                      className="w-full h-11 rounded-lg border border-white/10"
                    />
                  )}
                  <div className="flex items-center justify-between gap-1">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-white truncate">
                        {opt.label}
                      </p>
                      <p className="text-[10px] text-zinc-500 truncate">
                        {opt.category}
                      </p>
                    </div>
                    {opt.id !== "none" && !isProOrHigher && (
                      <span className="px-1.5 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/30 text-amber-300 text-[9px] font-mono uppercase font-bold shrink-0">
                        PRO
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
