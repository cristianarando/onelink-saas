"use client";

import React, { useState } from "react";
import {
  Smartphone,
  Monitor,
  QrCode,
  ChevronRight,
  Wifi,
  BatteryCharging,
  Signal,
  Coffee,
  Lock,
  StickyNote,
  Copy,
  Check,
  Sparkles,
  Clock,
  Layers,
  Search,
} from "lucide-react";
import { StudioLinkItem } from "./LinkCard";
import { renderLinkIcon } from "./IconHelper";
import { SocialIcon } from "@/components/profile/SocialIcon";
import { HeroArtworkBanner } from "@/components/profile/HeroArtworkBanner";
import { AmbientParticlesCanvas } from "@/components/fx/AmbientParticlesCanvas";
import { BlurredGatedTeaser } from "@/components/fx/BlurredGatedTeaser";
import { KineticHeroBanner } from "@/components/fx/KineticHeroBanner";
import { KineticSocialChips } from "@/components/fx/KineticSocialChips";
import { KineticSlashCard } from "@/components/fx/KineticSlashCard";
import { TypewriterTitle } from "@/components/fx/TypewriterTitle";
import { EmbedBlock } from "@/components/profile/EmbedBlock";
import { formatExpirationCountdown } from "@/lib/embed-parser";
import {
  getSubstrateBackgroundLayers,
  getSurfaceButtonStyle,
  getThemeAccentPillStyle,
  getThemeSpotlightShadow,
  hexToRgba,
  resolveSurfaceTheme,
} from "@/lib/theme-engine";
import { QrCodeModal } from "./QrCodeModal";
import type { ProWidgetsConfig, PublicProfileMetrics } from "@repo/shared";
import { AudioWidget, willAudioWidgetRender } from "@/components/widgets/AudioWidget";
import {
  MetricPresenceTile,
  willMetricTileRender,
} from "@/components/widgets/MetricPresenceTile";
import { ContactCtaCard } from "@/components/widgets/ContactCtaCard";

export interface PhonePreviewTheme {
  bgType?: "SOLID" | "GRADIENT" | "IMAGE" | string;
  bgValue?: string;
  bgPattern?: string | null;
  bgScrimOpacity?: number | null;
  bgBlur?: number | null;
  cardStyle?: string | null;
  heroArtwork?: string | null;
  accentColor?: string | null;
  particleEffect?: string | null;
  titleEffect?: string | null;
  heroStyle?: string | null;
  heroBannerUrl?: string | null;
  socialStyle?: string | null;
  scrollAutoActivate?: boolean | null;
  stickyMobileBar?: boolean | null;
  layoutMode?: string | null;
  enablePublicFilters?: boolean | null;
  proWidgets?: ProWidgetsConfig | null;
  btnStyle?: "FILLED" | "OUTLINE" | "SHADOW" | "ROUNDED" | "GLASS" | string;
  btnColor?: string;
  btnTextColor?: string;
  textColor?: string;
  btnRadius?: number;
  fontFamily?: string;
}

export interface PhonePreviewProps {
  items: StudioLinkItem[];
  username?: string;
  displayName?: string;
  bio?: string;
  avatarUrl?: string;
  theme?: PhonePreviewTheme | null;
  className?: string;
  socialLinks?: Array<{ id: string; platform: string; url: string; isActive?: boolean }>;
}

const emptySubscribe = () => () => {};
let cachedClientTime: number | null = null;
const getClientTime = () => {
  if (cachedClientTime === null) {
    cachedClientTime = Date.now();
  }
  return cachedClientTime;
};
const getServerTime = () => null;

export function PhonePreview({
  items,
  username = "crisarando",
  displayName = "Cristian Arando",
  bio = "Scaling distributed systems & building clean developer tools.",
  avatarUrl = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
  theme,
  className = "",
  socialLinks = [],
}: PhonePreviewProps) {
  const [device, setDevice] = useState<"mobile" | "desktop">("mobile");
  const [copied, setCopied] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [activeNoteModal, setActiveNoteModal] = useState<{ title: string; content: string } | null>(null);
  const [copiedNote, setCopiedNote] = useState(false);

  const now = React.useSyncExternalStore(
    emptySubscribe,
    getClientTime,
    getServerTime
  );

  const activeItems = [...items]
    .sort((a, b) => a.position - b.position)
    .filter((item) => {
      if (!item.isActive) return false;
      if (now === null) return true;
      if (item.startsAt && new Date(item.startsAt).getTime() > now) return false;
      if (item.expiresAt && new Date(item.expiresAt).getTime() < now) return false;
      return true;
    });

  const fullProfileUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/${username}`
      : `https://onelink-saas.vercel.app/${username}`;

  const handleCopy = async () => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(fullProfileUrl);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const getLinkIcon = (url: string, thumbnailUrl?: string | null) => {
    return renderLinkIcon(thumbnailUrl, url, "w-3.5 h-3.5 text-current opacity-85");
  };

  const surface = resolveSurfaceTheme({
    bgType: theme?.bgType,
    bgValue: theme?.bgValue || "#0e0e10",
    bgPattern: theme?.bgPattern,
    bgScrimOpacity: theme?.bgScrimOpacity,
    bgBlur: theme?.bgBlur,
    cardStyle: theme?.cardStyle,
    heroArtwork: theme?.heroArtwork,
    accentColor: theme?.accentColor,
    particleEffect: theme?.particleEffect,
    titleEffect: theme?.titleEffect,
    heroStyle: theme?.heroStyle,
    heroBannerUrl: theme?.heroBannerUrl,
    socialStyle: theme?.socialStyle,
    scrollAutoActivate: theme?.scrollAutoActivate,
    stickyMobileBar: theme?.stickyMobileBar,
    layoutMode: theme?.layoutMode,
    enablePublicFilters: theme?.enablePublicFilters,
    proWidgets: theme?.proWidgets,
    btnStyle: theme?.btnStyle || "ROUNDED",
    btnColor: theme?.btnColor || "#18181b",
    btnTextColor: theme?.btnTextColor || "#fafafa",
    textColor: theme?.textColor || "#fafafa",
    btnRadius: typeof theme?.btnRadius === "number" ? theme.btnRadius : 9999,
    fontFamily: theme?.fontFamily,
  });
  const buttonSurface = getSurfaceButtonStyle({
    bgType: theme?.bgType,
    bgValue: theme?.bgValue || "#0e0e10",
    bgPattern: theme?.bgPattern,
    bgScrimOpacity: theme?.bgScrimOpacity,
    bgBlur: theme?.bgBlur,
    cardStyle: theme?.cardStyle,
    heroArtwork: theme?.heroArtwork,
    accentColor: theme?.accentColor,
    particleEffect: theme?.particleEffect,
    titleEffect: theme?.titleEffect,
    heroStyle: theme?.heroStyle,
    heroBannerUrl: theme?.heroBannerUrl,
    socialStyle: theme?.socialStyle,
    scrollAutoActivate: theme?.scrollAutoActivate,
    stickyMobileBar: theme?.stickyMobileBar,
    layoutMode: theme?.layoutMode,
    enablePublicFilters: theme?.enablePublicFilters,
    proWidgets: theme?.proWidgets,
    btnStyle: theme?.btnStyle || "ROUNDED",
    btnColor: theme?.btnColor || "#18181b",
    btnTextColor: theme?.btnTextColor || "#fafafa",
    textColor: theme?.textColor || "#fafafa",
    btnRadius: typeof theme?.btnRadius === "number" ? theme.btnRadius : 9999,
    fontFamily: theme?.fontFamily,
  });

  const bgLayers = getSubstrateBackgroundLayers({
    bgType: theme?.bgType,
    bgValue: surface.bgValue,
    bgPattern: surface.bgPattern,
    bgScrimOpacity: surface.bgScrimOpacity,
    bgBlur: surface.bgBlur,
    accentColor: surface.accentColor,
    btnColor: surface.btnColor,
  });
  const screenBgStyle = bgLayers.containerStyle;
  const previewTextColor = surface.textColor;
  const previewFont = surface.bodyFontFamily;
  const previewHeadingFont = surface.headingFontFamily;

  const isPageLight = surface.isPageLight;
  const isEffectiveBtnLight = buttonSurface.isEffectiveBtnLight;
  const isDesktopBento = device === "desktop" && surface.layoutMode === "BENTO";
  const isCompactList = surface.layoutMode === "LIST";

  const effectiveAvatar =
    avatarUrl && avatarUrl.trim().length > 0
      ? avatarUrl.trim()
      : "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80";

  const previewClicks = activeItems.reduce(
    (sum, item) => sum + (Number(item.clicks) || 0),
    0
  );
  const previewMetrics: PublicProfileMetrics = {
    totalClicks: previewClicks,
    activeLinksCount: activeItems.filter((item) => item.type !== "HEADER" && item.type !== "DIVIDER").length,
    hubCount: activeItems.filter((item) => item.type === "HUB").length,
    dailySeries7d:
      previewClicks > 0
        ? [
            Math.max(1, Math.round(previewClicks * 0.1)),
            Math.max(1, Math.round(previewClicks * 0.13)),
            Math.max(1, Math.round(previewClicks * 0.11)),
            Math.max(1, Math.round(previewClicks * 0.16)),
            Math.max(1, Math.round(previewClicks * 0.14)),
            Math.max(1, Math.round(previewClicks * 0.19)),
            Math.max(1, Math.round(previewClicks * 0.17)),
          ]
        : [3, 6, 4, 8, 11, 9, 14],
  };

  const renderBackdropLayers = () => {
    const hasParticles = surface.particleEffect !== "NONE";
    if (
      !bgLayers.wallpaperStyle &&
      !bgLayers.scrimStyle &&
      !bgLayers.patternStyle &&
      !hasParticles
    ) {
      return null;
    }
    return (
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
        {hasParticles && (
          <AmbientParticlesCanvas
            previewContained
            mode={surface.particleEffect}
            accentColor={surface.accentColor}
            isLight={isPageLight}
          />
        )}
      </div>
    );
  };

  const renderItemsCollection = () => {
    if (activeItems.length === 0) {
      return (
        <div
          className={`py-8 text-center px-4 rounded-xl border border-dashed text-xs ${
            isPageLight
              ? "border-zinc-300 text-zinc-600"
              : "border-zinc-800 text-zinc-500"
          }`}
        >
          No active links published yet. Toggle a link on the left to preview it here!
        </div>
      );
    }

    return (
      <div
        className={
          isDesktopBento
            ? "grid grid-cols-2 grid-flow-row-dense gap-2 w-full pb-4"
            : `flex flex-col ${isCompactList ? "space-y-1.5" : "space-y-2.5"} mt-6 w-full pb-6`
        }
      >
        {surface.enablePublicFilters && (
          <div
            className={`${isDesktopBento ? "col-span-2 mb-1" : "mb-1"} flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-[10px] ${
              isPageLight
                ? "bg-white/75 border-black/10 text-zinc-700"
                : "bg-black/40 border-white/10 text-zinc-300"
            }`}
          >
            <span className="inline-flex items-center gap-1.5 opacity-75 truncate">
              <Search className="w-3 h-3 shrink-0" />
              <span>Search &amp; filter...</span>
            </span>
            <span className="px-1.5 py-0.5 rounded bg-white/10 font-mono text-[9px] shrink-0">
              All
            </span>
          </div>
        )}
        {activeItems.map((item, idx) => {
          const isFullBento =
            item.type === "HEADER" ||
            item.type === "DIVIDER" ||
            item.type === "EMBED" ||
            item.colSpan === 2;
          const wrapSpanClass = isDesktopBento && isFullBento ? "col-span-2" : "";

          if (item.type === "HEADER") {
            return (
              <div
                key={item.id}
                className={`w-full text-center ${isDesktopBento ? "mt-2 mb-1 col-span-2" : "mt-5 mb-2"}`}
              >
                <span
                  className="text-[11px] uppercase font-semibold tracking-wider"
                  style={{
                    color: isPageLight ? "#0f172a" : previewTextColor,
                    opacity: 0.75,
                  }}
                >
                  {item.title}
                </span>
              </div>
            );
          }

          if (item.type === "DIVIDER") {
            return (
              <div
                key={item.id}
                className={`w-full flex items-center justify-center ${isDesktopBento ? "my-1.5 col-span-2" : "my-4"}`}
              >
                <div className={`w-full border-t ${isPageLight ? "border-black/10" : "border-white/10"}`} />
              </div>
            );
          }

          if (item.type === "DONATION") {
            const donationPillStyle = getThemeAccentPillStyle(
              surface.accentColor,
              isPageLight,
              isPageLight ? "#09090b" : "#fafafa"
            );
            return (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  ...buttonSurface.style,
                  borderColor:
                    hexToRgba(surface.accentColor, 0.35) ||
                    buttonSurface.style.borderColor,
                }}
                className={`phone-item w-full flex items-center justify-between ${
                  isCompactList ? "p-2.5" : "p-3"
                } text-left transition-all duration-150 group cursor-pointer shadow-sm ${wrapSpanClass}`}
              >
                <div className="flex items-center space-x-2.5 min-w-0 pr-2">
                  <div
                    style={donationPillStyle}
                    className="w-7 h-7 rounded-full border flex items-center justify-center shrink-0"
                  >
                    <Coffee className="w-3.5 h-3.5" />
                  </div>
                  <div className="truncate">
                    <span
                      className="text-xs truncate font-semibold block"
                      style={{ color: buttonSurface.effectiveTextColor }}
                    >
                      {item.title}
                    </span>
                  </div>
                </div>
                <span
                  style={donationPillStyle}
                  className="px-2 py-0.5 rounded-full border text-[10px] font-mono font-bold uppercase tracking-wider shrink-0 transition-all"
                >
                  Tip
                </span>
              </a>
            );
          }

          if (item.type === "EMBED") {
            return (
              <div key={item.id} className={wrapSpanClass}>
                <EmbedBlock
                  id={item.id}
                  title={item.title}
                  url={item.url}
                  content={item.content}
                  badge={item.badge}
                  isFeatured={item.isFeatured}
                  countdownLabel={formatExpirationCountdown(item.expiresAt, now)}
                  isPageLight={isPageLight}
                  btnStyle={surface.btnStyle}
                  btnColor={surface.btnColor}
                  btnTextColor={buttonSurface.effectiveTextColor}
                  btnRadius={surface.btnRadius}
                  accentColor={surface.accentColor}
                  cardStyle={surface.cardStyle}
                  compact={isCompactList}
                  compactPreview
                />
              </div>
            );
          }

          if (item.type === "NOTE") {
            const notePillStyle = getThemeAccentPillStyle(
              surface.accentColor,
              isPageLight,
              isPageLight ? "#09090b" : "#fafafa"
            );
            return (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  setActiveNoteModal({
                    title: item.title,
                    content: item.content || (item.url && item.url !== "#" ? item.url : ""),
                  })
                }
                style={{
                  ...buttonSurface.style,
                  borderColor:
                    hexToRgba(surface.accentColor, 0.3) ||
                    buttonSurface.style.borderColor,
                }}
                className={`phone-item w-full flex items-center justify-between ${
                  isCompactList ? "p-2.5" : "p-3"
                } text-left transition-all duration-150 group cursor-pointer shadow-sm ${wrapSpanClass}`}
              >
                <div className="flex items-center space-x-2.5 min-w-0 pr-2">
                  <div
                    style={notePillStyle}
                    className="w-7 h-7 rounded-full border flex items-center justify-center shrink-0"
                  >
                    <StickyNote className="w-3.5 h-3.5" />
                  </div>
                  <div className="truncate">
                    <span
                      className="text-xs truncate font-semibold block"
                      style={{ color: buttonSurface.effectiveTextColor }}
                    >
                      {item.title}
                    </span>
                    <span
                      className="text-[10px] truncate block opacity-70"
                      style={{ color: buttonSurface.effectiveTextColor }}
                    >
                      Tap to read creator note
                    </span>
                  </div>
                </div>
                <span
                  style={notePillStyle}
                  className="px-2 py-0.5 rounded-full border text-[9px] font-mono font-bold uppercase tracking-wider shrink-0 transition-all"
                >
                  Note
                </span>
              </button>
            );
          }

          const previewCountdown = formatExpirationCountdown(item.expiresAt, now);
          const isHub = item.type === "HUB";
          const isKinetic = surface.cardStyle === "KINETIC_SLASH";

          if (
            (isKinetic || surface.proWidgets.teaser.enabledEverywhere) &&
            (item.isPasswordProtected || item.isAgeRestricted)
          ) {
            return (
              <div key={item.id} className={wrapSpanClass}>
                <BlurredGatedTeaser
                  title={item.title}
                  thumbnailUrl={item.thumbnailUrl}
                  isPasswordProtected={item.isPasswordProtected}
                  isAgeRestricted={item.isAgeRestricted}
                  accentColor={surface.accentColor}
                  tint={surface.proWidgets.teaser.tint}
                  kineticMode={isKinetic}
                  pageBgColor={surface.bgValue}
                  isPageLight={isPageLight}
                  onUnlockClick={() => {}}
                />
              </div>
            );
          }

          if (isKinetic) {
            return (
              <div key={item.id} className={wrapSpanClass}>
                <KineticSlashCard
                  title={item.title}
                  url={item.url}
                  href={item.url || "#"}
                  thumbnailUrl={item.thumbnailUrl}
                  badge={item.badge || (isHub ? "HUB" : undefined)}
                  isFeatured={item.isFeatured}
                  countdownLabel={previewCountdown}
                  accentColor={surface.accentColor}
                  surfaceStyle={buttonSurface.style}
                  textColor={buttonSurface.effectiveTextColor}
                  isEffectiveBtnLight={isEffectiveBtnLight}
                  cardIndex={idx}
                  compact={isCompactList}
                  scrollAutoActivate={surface.scrollAutoActivate}
                />
              </div>
            );
          }

          const previewPillStyle = getThemeAccentPillStyle(
            surface.accentColor,
            isEffectiveBtnLight,
            buttonSurface.effectiveTextColor
          );

          return (
            <a
              key={item.id}
              href={item.url || "#"}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                ...buttonSurface.style,
                ...(item.isFeatured
                  ? { boxShadow: getThemeSpotlightShadow(surface.accentColor) }
                  : {}),
              }}
              className={`phone-item w-full flex ${
                isDesktopBento ? "flex-col items-start justify-between min-h-20 gap-2 p-2.5" : isCompactList ? "items-center justify-between p-2" : "items-center justify-between p-3"
              } text-left transition-all duration-150 group cursor-pointer shadow-sm ${wrapSpanClass}`}
            >
              <div
                className="flex items-center space-x-2 min-w-0 pr-1"
                style={{ color: buttonSurface.effectiveTextColor }}
              >
                <div className="shrink-0">
                  {isHub ? (
                    <Layers className="w-3.5 h-3.5 opacity-85" />
                  ) : (
                    getLinkIcon(item.url, item.thumbnailUrl)
                  )}
                </div>
                <span
                  className="text-xs truncate font-medium group-hover:opacity-80 transition-opacity"
                  style={{ color: buttonSurface.effectiveTextColor }}
                >
                  {item.title}
                </span>
              </div>
              <div className="flex items-center space-x-1 shrink-0">
                {isHub && (
                  <span
                    style={previewPillStyle}
                    className="px-1.5 py-0.5 rounded border text-[8px] font-mono font-bold"
                  >
                    HUB
                  </span>
                )}
                {item.isFeatured && (
                  <span
                    style={previewPillStyle}
                    className="p-0.5 rounded-full border"
                    title="Spotlight"
                  >
                    <Sparkles className="w-2.5 h-2.5" />
                  </span>
                )}
                {previewCountdown && (
                  <span
                    style={previewPillStyle}
                    className="px-1.5 py-0.5 rounded-full border text-[8px] font-mono font-semibold flex items-center gap-0.5"
                  >
                    <Clock className="w-2.5 h-2.5" />
                    <span>{previewCountdown}</span>
                  </span>
                )}
                {item.badge && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider shrink-0 ${
                      isEffectiveBtnLight
                        ? "bg-black/10 border border-black/15 text-zinc-950"
                        : "bg-white/15 border border-white/20 text-white"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
                {item.isPasswordProtected && (
                  <span
                    style={previewPillStyle}
                    className="px-1 py-0.5 rounded border flex items-center"
                  >
                    <Lock className="w-2.5 h-2.5" />
                  </span>
                )}
                {item.isAgeRestricted && (
                  <span
                    style={previewPillStyle}
                    className="px-1.5 py-0.5 rounded border text-[9px] font-bold"
                  >
                    18+
                  </span>
                )}
                <ChevronRight
                  className="w-3.5 h-3.5 opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all"
                  style={{ color: buttonSurface.effectiveTextColor }}
                />
              </div>
            </a>
          );
        })}
      </div>
    );
  };

  const renderProfileContent = () => {
    const heroBlock = (
      <div
        className={`flex flex-col items-center text-center ${
          isDesktopBento
            ? `p-3 rounded-xl border ${
                isPageLight
                  ? "bg-white/65 border-black/10"
                  : "bg-black/30 border-white/10"
              }`
            : "mt-2"
        }`}
      >
        {surface.heroStyle === "FULL_BLEED" && (
          <KineticHeroBanner
            compactPreview
            heroBannerUrl={surface.heroBannerUrl}
            displayName={displayName}
            canvasColor={surface.bgValue}
            accentColor={surface.accentColor}
            className={`${
              isDesktopBento
                ? "-mx-3 -mt-3 w-[calc(100%+1.5rem)] rounded-t-xl"
                : "-mx-3.5 sm:-mx-5 -mt-2 w-[calc(100%+1.75rem)] sm:w-[calc(100%+2.5rem)] rounded-t-xl"
            } mb-0`}
          />
        )}

        <HeroArtworkBanner
          artworkId={surface.heroArtwork}
          accentColor={surface.accentColor}
          secondaryColor={previewTextColor}
          isLight={isPageLight}
          uid={`preview-${device}`}
          compact
          className={`w-full ${isDesktopBento ? "h-14" : "h-20"} mb-3 rounded-xl border ${
            isPageLight ? "border-black/10" : "border-white/10"
          }`}
        />

        {/* Avatar */}
        <div
          className={`relative z-10 ${
            surface.heroStyle === "FULL_BLEED" && surface.heroArtwork === "none"
              ? isDesktopBento
                ? "-mt-6 mb-1"
                : "-mt-8 mb-1.5"
              : ""
          } ${isDesktopBento ? "w-14 h-14" : "w-20 h-20"} rounded-full p-0.5 ring-2 overflow-hidden shadow-md ${
            isPageLight ? "ring-black/15 bg-zinc-200" : "ring-white/30 bg-zinc-900"
          }`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={effectiveAvatar}
            alt={displayName}
            className="w-full h-full rounded-full object-cover"
          />
        </div>

        {/* Name & Handle */}
        <div className="flex items-center justify-center mt-2">
          <TypewriterTitle
            text={displayName}
            effect={surface.titleEffect}
            accentColor={surface.accentColor}
            as="h2"
            className={`${isDesktopBento ? "text-sm" : "text-base"} font-semibold tracking-tight`}
            style={{ fontFamily: previewHeadingFont, color: previewTextColor }}
          />
        </div>

        <p className="text-[11px] font-mono mt-0.5 opacity-65" style={{ color: previewTextColor }}>
          @{username}
        </p>
        <p className="text-[11px] max-w-65 mt-1.5 leading-relaxed opacity-85" style={{ color: previewTextColor }}>
          {bio}
        </p>

        {/* Social Icons Strip in Phone Preview */}
        {socialLinks && socialLinks.filter((s) => s.isActive !== false).length > 0 && (
          surface.socialStyle === "KINETIC_STATIC" ||
          surface.socialStyle === "KINETIC_WAVE" ? (
            <KineticSocialChips
              compact
              socials={socialLinks}
              mode={surface.socialStyle}
              accentColor={surface.accentColor}
              isPageLight={isPageLight}
              className="mt-3 w-full"
            />
          ) : (
            <div className="flex items-center justify-center flex-wrap gap-2 mt-3 w-full">
              {socialLinks
                .filter((s) => s.isActive !== false)
                .map((s) => (
                  <SocialIcon
                    key={s.id}
                    platform={s.platform}
                    url={s.url}
                    isPageLight={isPageLight}
                  />
                ))}
            </div>
          )
        )}
      </div>
    );

    const showPreviewAudio = willAudioWidgetRender(surface.proWidgets.audio);
    const showPreviewMetric = willMetricTileRender(
      surface.proWidgets.metricTile,
      previewMetrics
    );
    const showPreviewCta = surface.proWidgets.contactCta.enabled;

    const previewWidgetsTop =
      showPreviewAudio || showPreviewMetric ? (
        <div className="space-y-2 mt-3 w-full">
          {showPreviewAudio && (
            <AudioWidget
              compact
              audio={surface.proWidgets.audio}
              accentColor={surface.accentColor}
              isPageLight={isPageLight}
            />
          )}
          {showPreviewMetric && (
            <MetricPresenceTile
              compact
              skipRemoteFetch
              metricTile={surface.proWidgets.metricTile}
              metrics={previewMetrics}
              accentColor={surface.accentColor}
              isPageLight={isPageLight}
            />
          )}
        </div>
      ) : null;

    const previewWidgetsBottom = showPreviewCta ? (
      <div className="w-full pb-4">
        <ContactCtaCard
          compact
          previewMode
          contactCta={surface.proWidgets.contactCta}
          accentColor={surface.accentColor}
          isPageLight={isPageLight}
        />
      </div>
    ) : null;

    if (isDesktopBento) {
      return (
        <div className="grid grid-cols-12 gap-3.5 items-start mt-1">
          <div className="col-span-5">{heroBlock}</div>
          <div className="col-span-7 space-y-2.5">
            {previewWidgetsTop}
            {renderItemsCollection()}
            {previewWidgetsBottom}
          </div>
        </div>
      );
    }

    return (
      <>
        {device === "mobile" && surface.stickyMobileBar && (
          <div
            style={{ borderBottom: `2px solid ${surface.accentColor}` }}
            className={`flex items-center justify-between gap-2 px-2.5 py-1.5 mb-2.5 rounded-lg backdrop-blur-md ${
              isPageLight
                ? "bg-white/80 text-zinc-900"
                : "bg-black/65 text-white"
            }`}
          >
            <span className="text-[10px] font-semibold truncate">{displayName}</span>
            <span
              style={{ color: surface.accentColor, borderColor: surface.accentColor }}
              className="text-[8px] font-mono uppercase px-1.5 py-0.5 rounded-full border shrink-0"
            >
              Sticky
            </span>
          </div>
        )}
        {heroBlock}
        {previewWidgetsTop}
        {renderItemsCollection()}
        {previewWidgetsBottom}
      </>
    );
  };

  return (
    <section
      className={`w-full lg:w-[40%] bg-[#09090b] flex flex-col items-center justify-start p-4 sm:p-6 lg:p-8 relative min-h-150 h-full overflow-y-auto border-t lg:border-t-0 lg:border-l border-white/5 select-none custom-scrollbar ${className}`}
    >
      {/* Top Preview Control Bar */}
      <div className="w-full max-w-97.5 flex items-center justify-between pb-5">
        {/* Device toggle */}
        <div className="relative inline-flex p-1 rounded-full bg-zinc-900 border border-white/10">
          <button
            onClick={() => setDevice("mobile")}
            className={`px-3 py-1 rounded-full text-xs font-medium flex items-center space-x-1.5 transition-all ${
              device === "mobile"
                ? "bg-zinc-800 text-white shadow-sm border border-zinc-600"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Mobile</span>
          </button>
          <button
            onClick={() => setDevice("desktop")}
            className={`px-3 py-1 rounded-full text-xs font-medium flex items-center space-x-1.5 transition-all ${
              device === "desktop"
                ? "bg-zinc-800 text-white shadow-sm border border-zinc-600"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>Desktop</span>
          </button>
        </div>

        {/* Live link badge & QR */}
        <div className="flex items-center space-x-2">
          <button
            onClick={handleCopy}
            className="flex items-center space-x-2 px-3 py-1 rounded-full bg-zinc-900 border border-white/10 hover:border-zinc-500 hover:bg-zinc-800/80 text-xs font-mono text-zinc-300 active:scale-95 transition-all group"
            title="Click to copy profile URL"
          >
            <span className="relative flex h-2 w-2">
              <span className="beacon-ripple absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400 shadow-[0_0_8px_#34d399]" />
            </span>
            <span>{copied ? "Copied!" : `onelink.bio/${username}`}</span>
          </button>

          <button
            onClick={() => setShowQrModal(true)}
            className="w-7 h-7 rounded-full bg-zinc-900 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white hover:border-zinc-500 active:scale-90 transition-all"
            title="Show QR Code"
          >
            <QrCode className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Frame Container */}
      {device === "desktop" ? (
        <div className="w-full max-w-77.5 xs:max-w-85 sm:max-w-105 md:max-w-120 lg:max-w-130 flex flex-col items-center select-none my-auto transition-all duration-300 drop-shadow-2xl">
          {/* Laptop Screen Lid / Shell */}
          <div className="w-full bg-[#1c1c1f] rounded-t-2xl p-2 pb-0 shadow-[0_20px_50px_rgba(0,0,0,0.8)] border border-[#38383e] ring-1 ring-white/10 relative">
            {/* Top Display Bezel with Centered Camera & TrueTone Sensor */}
            <div className="w-full flex items-center justify-center pb-1.5 pt-0.5">
              <div className="flex items-center space-x-1.5 px-2 py-0.5 rounded-full bg-[#0a0a0c]/80 border border-zinc-800">
                {/* Ambient Sensor */}
                <div className="w-1 h-1 rounded-full bg-zinc-700/60" />
                {/* Camera Lens */}
                <div className="w-2 h-2 rounded-full bg-[#050505] ring-1 ring-zinc-700/80 flex items-center justify-center">
                  <div className="w-1 h-1 rounded-full bg-[#1b3d54]" />
                </div>
              </div>
            </div>

            {/* Display Glass Panel with 1px Inner Border */}
            <div className="w-full rounded-t-lg overflow-hidden border border-white/5 shadow-inner">
              {/* macOS Browser Chrome Header */}
              <div className="w-full bg-[#141416]/95 backdrop-blur-md px-3.5 py-2 flex items-center justify-between border-b border-white/5 select-none">
                {/* Traffic Light Controls */}
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 rounded-full bg-[#ff5f56] border border-[#e0443e] shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)]" />
                  <div className="w-3 h-3 rounded-full bg-[#ffbd2e] border border-[#dea123] shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)]" />
                  <div className="w-3 h-3 rounded-full bg-[#27c93f] border border-[#1aab29] shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)]" />
                </div>

                {/* macOS Safari/Chrome Styled Unified Address Pill */}
                <div className="flex items-center space-x-2 px-4 py-1 rounded-full bg-[#09090b]/80 border border-white/10 text-[11px] font-mono text-zinc-300 max-w-72 truncate shadow-xs">
                  <Lock className="w-3 h-3 text-emerald-400 shrink-0" />
                  <span className="truncate">https://onelink.bio/{username}</span>
                </div>

                {/* Action Dummy Window Button */}
                <div className="flex items-center space-x-1.5 text-zinc-500">
                  <div className="w-2.5 h-2.5 rounded-xs border border-zinc-600/70" />
                  <div className="w-2.5 h-2.5 rounded-xs border border-zinc-600/70" />
                </div>
              </div>

              {/* Browser Screen Viewport */}
              <div
                style={{ ...screenBgStyle, fontFamily: previewFont }}
                className="w-full h-64 sm:h-80 lg:h-100 overflow-hidden flex flex-col relative transition-colors"
              >
                {renderBackdropLayers()}
                <div className="relative z-10 w-full h-full overflow-y-auto overflow-x-hidden flex flex-col px-4 sm:px-8 py-4 sm:py-6 custom-scrollbar">
                  {renderProfileContent()}
                </div>
              </div>
            </div>
          </div>

          {/* Central Recessed Dark Hinge */}
          <div className="w-[45%] h-1 bg-[#101012] border-t border-black/80 shadow-inner z-10" />

          {/* Precision CNC Machined Aluminum Unibody Base / Lower Deck */}
          <div className="w-[104%] h-4 bg-linear-to-b from-[#3a3a40] via-[#25252a] to-[#161619] rounded-b-xl shadow-2xl relative flex items-start justify-center border-t border-zinc-400/30">
            {/* Display Lift Thumb Notch */}
            <div className="w-20 h-1.5 bg-[#09090b] rounded-b-md shadow-[inset_0_1px_2px_rgba(0,0,0,0.9)] border-b border-white/15" />
          </div>

          {/* Under-Chassis Twin Rubber Feet */}
          <div className="w-[96%] flex justify-between px-6 -mt-0.5">
            <div className="w-6 h-0.5 bg-black/80 rounded-full" />
            <div className="w-6 h-0.5 bg-black/80 rounded-full" />
          </div>

          {/* Realistic Multi-Layer Ambient Perspective Shadows */}
          <div className="w-[98%] h-2 bg-black/60 blur-xs rounded-full -mt-0.5" />
          <div className="w-[86%] h-4 bg-black/40 blur-md rounded-full -mt-1.5" />
        </div>
      ) : (
        /* Mobile iPhone Frame */
        <div className="relative my-auto transition-all duration-300 w-67.5 xs:w-[290px] sm:w-85 lg:w-90 h-120 xs:h-[530px] sm:h-155 lg:h-175 rounded-[36px] sm:rounded-[52px] bg-black p-2.5 sm:p-3.5 shadow-2xl ring-1 ring-white/10 border-2 sm:border-4 border-zinc-800/80 shrink-0">
          {/* Dynamic Island Interior Screen */}
          <div
            style={{ ...screenBgStyle, fontFamily: previewFont }}
            className="w-full h-full overflow-hidden flex flex-col relative border border-white/5 rounded-[28px] sm:rounded-[40px] transition-colors"
          >
            {renderBackdropLayers()}
            <div className="relative z-10 w-full h-full overflow-y-auto overflow-x-hidden flex flex-col px-3.5 sm:px-5 py-3 sm:py-4 custom-scrollbar">
              {/* Status Bar */}
              <div
                className={`w-full flex items-center justify-between text-[11px] font-mono px-2 pt-1 mb-4 select-none ${
                  isPageLight ? "text-zinc-700" : "text-zinc-400"
                }`}
              >
                <span
                  className={`font-semibold ${
                    isPageLight ? "text-zinc-900" : "text-zinc-300"
                  }`}
                >
                  9:41
                </span>

                {/* Dynamic Island Pill with aura */}
                <div className="dynamic-island-aura w-24 h-5 rounded-full bg-black border border-white/10 flex items-center justify-between px-2 cursor-pointer hover:scale-105 transition-transform">
                  <div className="w-2.5 h-2.5 rounded-full bg-zinc-900 ring-1 ring-white/10" />
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                </div>

                <div
                  className={`flex items-center space-x-1.5 ${
                    isPageLight ? "text-zinc-700" : "text-zinc-400"
                  }`}
                >
                  <Signal className="w-3 h-3" />
                  <Wifi className="w-3 h-3" />
                  <BatteryCharging className="w-3.5 h-3.5" />
                </div>
              </div>

              {renderProfileContent()}
            </div>
          </div>
        </div>
      )}

      {/* QR Code Studio Modal */}
      <QrCodeModal
        isOpen={showQrModal}
        onClose={() => setShowQrModal(false)}
        profileUrl={fullProfileUrl}
        username={username}
      />

      {/* Note Reader Modal */}
      {activeNoteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-sm bg-zinc-900 border border-white/10 rounded-2xl p-5 sm:p-6 text-white shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center space-x-2">
                <div
                  style={getThemeAccentPillStyle(
                    surface.accentColor,
                    false,
                    "#fafafa"
                  )}
                  className="w-7 h-7 rounded-full border flex items-center justify-center"
                >
                  <StickyNote className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white leading-tight">
                    {activeNoteModal.title}
                  </h3>
                  <span className="text-[10px] font-mono text-zinc-400">
                    Creator Note from @{username}
                  </span>
                </div>
              </div>
              <button
                onClick={() => {
                  setActiveNoteModal(null);
                  setCopiedNote(false);
                }}
                className="w-7 h-7 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                ✕
              </button>
            </div>

            {/* Note Parchment / Slate Body */}
            <div className="max-h-60 overflow-y-auto p-4 rounded-xl bg-black/50 border border-white/5 font-sans text-xs sm:text-sm text-zinc-200 leading-relaxed whitespace-pre-wrap select-text custom-scrollbar">
              {activeNoteModal.content || "(Empty note content)"}
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-1">
              <span className="text-[10px] font-mono text-zinc-500">
                {activeNoteModal.content.split(/\s+/).filter(Boolean).length} words
              </span>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(activeNoteModal.content);
                    setCopiedNote(true);
                    setTimeout(() => setCopiedNote(false), 2000);
                  }}
                  className="px-3 py-1.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-mono flex items-center space-x-1.5 transition-all"
                >
                  {copiedNote ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedNote ? "Copied!" : "Copy Note"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveNoteModal(null);
                    setCopiedNote(false);
                  }}
                  className="px-4 py-1.5 rounded-full bg-white text-black font-semibold text-xs hover:bg-zinc-200 transition-all"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
