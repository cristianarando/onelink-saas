"use client";

import React from "react";
import { Sparkles, Zap } from "lucide-react";
import type {
  CardSurfaceStyle,
  HeroStyle,
  ParticleEffect,
  SocialChipsStyle,
  TitleEffect,
} from "@repo/shared";
import { ColorControlField } from "./ColorControlField";
import { STUDIO_ACCENT_SWATCHES, type WallpaperPresetOption } from "./AppearanceThemeTab";
import type { ThemePreset } from "./ThemePresetCard";

export interface FxOptionItem<T extends string> {
  id: T;
  label: string;
  isPro: boolean;
}

export interface AppearanceKineticTabProps {
  cardStyle: CardSurfaceStyle;
  accentColor: string;
  btnColor: string;
  btnTextColor: string;
  particleEffect: ParticleEffect;
  titleEffect: TitleEffect;
  heroStyle: HeroStyle;
  heroBannerUrl: string;
  socialStyle: SocialChipsStyle;
  scrollAutoActivate: boolean;
  stickyMobileBar: boolean;
  selectedThemeId: string;
  isCustomMode: boolean;
  isProOrHigher: boolean;
  starterPresets: ThemePreset[];
  wallpaperPresets: readonly WallpaperPresetOption[];
  particleOptions: ReadonlyArray<FxOptionItem<ParticleEffect>>;
  titleFxOptions: ReadonlyArray<FxOptionItem<TitleEffect>>;
  heroStyleOptions: ReadonlyArray<FxOptionItem<HeroStyle>>;
  socialStyleOptions: ReadonlyArray<FxOptionItem<SocialChipsStyle>>;
  onToggleKineticCards: () => void;
  onSelectStarterPreset: (preset: ThemePreset) => void;
  onChangeAccentColor: (val: string) => void;
  onChangeBtnColor: (val: string) => void;
  onChangeBtnTextColor: (val: string) => void;
  onChangeParticleEffect: (val: ParticleEffect) => void;
  onChangeTitleEffect: (val: TitleEffect) => void;
  onChangeHeroStyle: (val: HeroStyle) => void;
  onChangeHeroBannerUrl: (val: string) => void;
  onChangeSocialStyle: (val: SocialChipsStyle) => void;
  onToggleScrollAutoActivate: () => void;
  onToggleStickyMobileBar: () => void;
}

export function AppearanceKineticTab({
  cardStyle,
  accentColor,
  btnColor,
  btnTextColor,
  particleEffect,
  titleEffect,
  heroStyle,
  heroBannerUrl,
  socialStyle,
  scrollAutoActivate,
  stickyMobileBar,
  selectedThemeId,
  isCustomMode,
  isProOrHigher,
  starterPresets,
  wallpaperPresets,
  particleOptions,
  titleFxOptions,
  heroStyleOptions,
  socialStyleOptions,
  onToggleKineticCards,
  onSelectStarterPreset,
  onChangeAccentColor,
  onChangeBtnColor,
  onChangeBtnTextColor,
  onChangeParticleEffect,
  onChangeTitleEffect,
  onChangeHeroStyle,
  onChangeHeroBannerUrl,
  onChangeSocialStyle,
  onToggleScrollAutoActivate,
  onToggleStickyMobileBar,
}: AppearanceKineticTabProps) {
  const isKineticCardsActive = cardStyle === "KINETIC_SLASH";

  return (
    <section
      id="section-kinetic"
      className="space-y-6 bg-zinc-900/60 rounded-2xl p-5 sm:p-6 border border-white/5 select-none"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 pb-3.5">
        <div className="flex items-center space-x-2">
          <Sparkles className="w-4 h-4 text-white" />
          <h2 className="text-base font-semibold text-white tracking-tight">
            Kinetic Slash &amp; Modular FX Lab
          </h2>
        </div>
        <span className="text-[11px] font-mono uppercase text-zinc-400">
          {isProOrHigher ? "PRO FX UNLOCKED" : "MIXABLE MODULES · PRO"}
        </span>
      </div>

      {/* Master Toggle for -6deg Kinetic Cards */}
      <button
        type="button"
        onClick={onToggleKineticCards}
        className={`w-full rounded-xl p-4 border text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
          isKineticCardsActive
            ? "bg-zinc-800/90 border-white/50 text-white shadow-sm"
            : "bg-zinc-950/70 border-white/10 text-zinc-300 hover:border-zinc-500"
        }`}
      >
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center shrink-0 mt-0.5">
            <Zap className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-semibold flex items-center gap-2">
              <span>Kinetic Slash Cards (-6° Geometry)</span>
              {!isProOrHigher && (
                <span className="px-1.5 py-0.5 rounded bg-amber-400/15 border border-amber-400/30 text-amber-300 text-[9px] font-mono">
                  PRO
                </span>
              )}
            </p>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Slanted -6° architectural cards with accent slash border, wipe footer bar &amp; blurred gated teasers
            </p>
          </div>
        </div>
        <span
          className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold shrink-0 ${
            isKineticCardsActive
              ? "bg-emerald-500 text-zinc-950"
              : "bg-zinc-800 text-zinc-400"
          }`}
        >
          {isKineticCardsActive ? "ON" : "OFF"}
        </span>
      </button>

      {/* Full Custom Color Studio for Kinetic FX */}
      <div className="rounded-xl border border-white/10 bg-zinc-950/60 p-4 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono uppercase text-zinc-300 font-semibold">
            100% Custom Kinetic Color Palette
          </span>
          <span className="text-[10px] font-mono text-zinc-500">
            Pick or paste any #HEX
          </span>
        </div>

        <ColorControlField
          label="Kinetic Accent Color"
          hint="Slash wipe, particles, title glow & sticky bar"
          value={accentColor}
          fallbackHex="#fafafa"
          swatches={STUDIO_ACCENT_SWATCHES}
          onChange={onChangeAccentColor}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-white/5">
          <ColorControlField
            label="Card Surface Fill"
            value={btnColor}
            fallbackHex="#121215"
            swatches={["#09090b", "#121215", "#18181b", "#27272a", "#ffffff", "#f4f4f5"]}
            onChange={onChangeBtnColor}
          />
          <ColorControlField
            label="Card Label Text"
            value={btnTextColor}
            fallbackHex="#fafafa"
            quickToggles={[
              { label: "Light (#fafafa)", value: "#fafafa" },
              { label: "Dark (#09090b)", value: "#09090b" },
            ]}
            onChange={onChangeBtnTextColor}
          />
        </div>
      </div>

      {/* Optional 1-Click Starter Recipes */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label className="text-xs font-mono uppercase text-zinc-400">
            Optional 1-Click Starter Recipes
          </label>
          <span className="text-[10px] font-mono text-zinc-500">
            Prefills modules · Recolor freely above
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {starterPresets.map((preset) => {
            const isSelected = !isCustomMode && selectedThemeId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectStarterPreset(preset)}
                className={`tactile-card rounded-xl p-2.5 border text-left transition-all cursor-pointer flex items-center gap-2 ${
                  isSelected
                    ? "bg-zinc-800 border-white ring-2 ring-white/40"
                    : "bg-zinc-950/60 border-white/10 hover:border-zinc-500"
                }`}
              >
                <span
                  className="w-3.5 h-3.5 rounded-full border border-white/25 shrink-0"
                  style={{ backgroundColor: preset.accentColor || "#fafafa" }}
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white truncate">
                    {preset.name.replace("Kinetic ", "")}
                  </p>
                  <p className="text-[10px] text-zinc-500 truncate">
                    Starter recipe
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Modular FX Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/5">
        <div className="space-y-2">
          <label className="text-xs font-mono uppercase text-zinc-400">
            Ambient Particles Canvas
          </label>
          <div className="flex flex-wrap gap-1.5">
            {particleOptions.map((opt) => {
              const active = particleEffect === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeParticleEffect(opt.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 border transition-all cursor-pointer ${
                    active
                      ? "bg-white text-zinc-950 border-white font-semibold"
                      : "bg-zinc-950/70 border-white/10 text-zinc-300 hover:border-zinc-500"
                  }`}
                >
                  <span>{opt.label}</span>
                  {opt.isPro && !isProOrHigher && !active && (
                    <span className="text-[8px] font-mono text-amber-300 font-bold">
                      PRO
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-mono uppercase text-zinc-400">
            Title Effect Engine
          </label>
          <div className="flex flex-wrap gap-1.5">
            {titleFxOptions.map((opt) => {
              const active = titleEffect === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeTitleEffect(opt.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 border transition-all cursor-pointer ${
                    active
                      ? "bg-white text-zinc-950 border-white font-semibold"
                      : "bg-zinc-950/70 border-white/10 text-zinc-300 hover:border-zinc-500"
                  }`}
                >
                  <span>{opt.label}</span>
                  {opt.isPro && !isProOrHigher && !active && (
                    <span className="text-[8px] font-mono text-amber-300 font-bold">
                      PRO
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-mono uppercase text-zinc-400">
            Hero Header Mode
          </label>
          <div className="flex flex-wrap gap-1.5">
            {heroStyleOptions.map((opt) => {
              const active = heroStyle === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeHeroStyle(opt.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 border transition-all cursor-pointer ${
                    active
                      ? "bg-white text-zinc-950 border-white font-semibold"
                      : "bg-zinc-950/70 border-white/10 text-zinc-300 hover:border-zinc-500"
                  }`}
                >
                  <span>{opt.label}</span>
                  {opt.isPro && !isProOrHigher && !active && (
                    <span className="text-[8px] font-mono text-amber-300 font-bold">
                      PRO
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-mono uppercase text-zinc-400">
            Social Icons Style
          </label>
          <div className="flex flex-wrap gap-1.5">
            {socialStyleOptions.map((opt) => {
              const active = socialStyle === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeSocialStyle(opt.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 border transition-all cursor-pointer ${
                    active
                      ? "bg-white text-zinc-950 border-white font-semibold"
                      : "bg-zinc-950/70 border-white/10 text-zinc-300 hover:border-zinc-500"
                  }`}
                >
                  <span>{opt.label}</span>
                  {opt.isPro && !isProOrHigher && !active && (
                    <span className="text-[8px] font-mono text-amber-300 font-bold">
                      PRO
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {heroStyle === "FULL_BLEED" && (
        <div className="p-3.5 rounded-xl bg-zinc-950/70 border border-white/10 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-mono uppercase text-zinc-400">
              Full-Bleed Banner URL (Optional HTTPS)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {wallpaperPresets.slice(0, 3).map((wp) => (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() => onChangeHeroBannerUrl(wp.url)}
                  className="px-2 py-0.5 rounded bg-zinc-900 border border-white/10 text-[10px] font-mono text-zinc-300 hover:text-white cursor-pointer"
                >
                  {wp.label}
                </button>
              ))}
            </div>
          </div>
          <input
            type="url"
            value={heroBannerUrl}
            onChange={(e) => onChangeHeroBannerUrl(e.target.value)}
            placeholder="Leave blank for accent radial mesh or paste https://..."
            className="w-full px-3 py-1.5 rounded-lg bg-zinc-900 border border-white/10 text-xs font-mono text-white focus:outline-none focus:border-zinc-400"
          />
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-white/5">
        <button
          type="button"
          onClick={onToggleScrollAutoActivate}
          className={`rounded-xl p-3 border text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
            scrollAutoActivate
              ? "bg-zinc-800 border-white/50 text-white"
              : "bg-zinc-950/60 border-white/10 text-zinc-300 hover:border-zinc-500"
          }`}
        >
          <div>
            <p className="text-xs font-semibold flex items-center gap-1.5">
              <span>Scroll Center Activation</span>
              {!isProOrHigher && (
                <span className="px-1.5 py-0.5 rounded bg-amber-400/15 border border-amber-400/30 text-amber-300 text-[8px] font-mono">
                  PRO
                </span>
              )}
            </p>
            <p className="text-[10px] text-zinc-400 mt-0.5">
              Trigger Kinetic card wipe on mobile scroll center
            </p>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
              scrollAutoActivate
                ? "bg-emerald-500 text-zinc-950"
                : "bg-zinc-800 text-zinc-400"
            }`}
          >
            {scrollAutoActivate ? "ON" : "OFF"}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleStickyMobileBar}
          className={`rounded-xl p-3 border text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
            stickyMobileBar
              ? "bg-zinc-800 border-white/50 text-white"
              : "bg-zinc-950/60 border-white/10 text-zinc-300 hover:border-zinc-500"
          }`}
        >
          <div>
            <p className="text-xs font-semibold flex items-center gap-1.5">
              <span>Sticky Mobile Navbar</span>
              {!isProOrHigher && (
                <span className="px-1.5 py-0.5 rounded bg-amber-400/15 border border-amber-400/30 text-amber-300 text-[8px] font-mono">
                  PRO
                </span>
              )}
            </p>
            <p className="text-[10px] text-zinc-400 mt-0.5">
              Reveal frosted bar once hero scrolls past 75%
            </p>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
              stickyMobileBar
                ? "bg-emerald-500 text-zinc-950"
                : "bg-zinc-800 text-zinc-400"
            }`}
          >
            {stickyMobileBar ? "ON" : "OFF"}
          </span>
        </button>
      </div>
    </section>
  );
}
