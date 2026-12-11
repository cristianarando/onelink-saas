"use client";

import React, { useState, useEffect } from "react";
import { ShieldAlert, ChevronRight, Lock, Coffee, StickyNote, Copy, Check, Clock, Sparkles, Play, Layers, GitBranch } from "lucide-react";
import type { HubConfig, TeaserTint } from "@repo/shared";
import { BlurredGatedTeaser } from "@/components/fx/BlurredGatedTeaser";
import { KineticSlashCard } from "@/components/fx/KineticSlashCard";
import { ProtectedLinkModal } from "./ProtectedLinkModal";
import { AgeGateModal } from "./AgeGateModal";
import { EmbedBlock } from "./EmbedBlock";
import { formatExpirationCountdown } from "@/lib/embed-parser";
import { renderLinkIcon } from "@/components/studio/IconHelper";
import { getApiBaseUrl } from "@/lib/api-config";
import {
  getSurfaceButtonStyle,
  getThemeAccentPillStyle,
  getThemeSpotlightShadow,
  hexToRgba,
  isLightColor,
  resolveSurfaceTheme,
} from "@/lib/theme-engine";

interface LinkPillProps {
  id: string;
  title: string;
  url: string | null;
  content?: string | null;
  type: "LINK" | "HEADER" | "DIVIDER" | "DONATION" | "NOTE" | "EMBED" | "HUB";
  thumbnailUrl: string | null;
  profileId: string;
  username?: string;
  badge?: string | null;
  isFeatured?: boolean;
  expiresAt?: string | null;
  btnStyle?: string;
  btnColor?: string;
  btnTextColor?: string;
  btnRadius?: number;
  cardStyle?: string;
  accentColor?: string;
  scrollAutoActivate?: boolean;
  cardIndex?: number;
  isPasswordProtected?: boolean;
  isAgeRestricted?: boolean;
  category?: string | null;
  tags?: string[];
  colSpan?: number | null;
  hubSlug?: string | null;
  hubConfig?: HubConfig | null;
  hasSmartRouting?: boolean;
  bentoCard?: boolean;
  compactList?: boolean;
  teaserEnabledEverywhere?: boolean;
  teaserTint?: TeaserTint;
  pageBgColor?: string;
  pageTextColor?: string;
}

export function LinkPill({
  id,
  title,
  url,
  content,
  type,
  thumbnailUrl,
  profileId,
  username,
  badge,
  isFeatured = false,
  expiresAt,
  btnStyle = "FILLED",
  btnColor = "#27272a",
  btnTextColor = "#ffffff",
  btnRadius = 9999,
  cardStyle = "DEFAULT",
  accentColor,
  scrollAutoActivate = false,
  cardIndex = 0,
  isPasswordProtected = false,
  isAgeRestricted = false,
  category,
  tags,
  colSpan,
  hubSlug,
  hubConfig,
  hasSmartRouting = false,
  bentoCard = false,
  compactList = false,
  teaserEnabledEverywhere = false,
  teaserTint = "accent",
  pageBgColor,
  pageTextColor,
}: LinkPillProps) {
  const [showAgeGate, setShowAgeGate] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [copiedNote, setCopiedNote] = useState(false);
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [agePassed, setAgePassed] = useState(false);
  const [embedUnlockedUrl, setEmbedUnlockedUrl] = useState<string | null>(null);

  useEffect(() => {
    if (type !== "EMBED" || !isAgeRestricted) return;
    const checkVerified = () => {
      if (
        typeof window !== "undefined" &&
        sessionStorage.getItem("onelink_age_verified") === "true"
      ) {
        setAgePassed(true);
      }
    };
    const timer = setTimeout(checkVerified, 0);
    return () => clearTimeout(timer);
  }, [type, isAgeRestricted]);

  useEffect(() => {
    if (!expiresAt) return;
    const initTimer = setTimeout(() => setNowMs(Date.now()), 0);
    const interval = setInterval(() => setNowMs(Date.now()), 60000);
    return () => {
      clearTimeout(initTimer);
      clearInterval(interval);
    };
  }, [expiresAt]);

  const countdownLabel = formatExpirationCountdown(expiresAt, nowMs);

  const effectiveBgForLight =
    pageBgColor ||
    (isLightColor(btnColor) && btnTextColor !== "#ffffff" ? "#ffffff" : undefined);
  const surface = resolveSurfaceTheme({
    bgValue: effectiveBgForLight,
    btnStyle,
    btnColor,
    btnTextColor,
    btnRadius,
    cardStyle,
    accentColor,
    textColor: pageTextColor,
  });
  const buttonSurface = getSurfaceButtonStyle({
    bgValue: effectiveBgForLight,
    btnStyle,
    btnColor,
    btnTextColor,
    btnRadius,
    cardStyle,
    accentColor,
    textColor: pageTextColor,
  });
  const isPageLight = surface.isPageLight;
  const isEffectiveBtnLight = buttonSurface.isEffectiveBtnLight;
  const themePillStyle = getThemeAccentPillStyle(
    surface.accentColor,
    isEffectiveBtnLight,
    buttonSurface.effectiveTextColor
  );
  const pagePillStyle = getThemeAccentPillStyle(
    surface.accentColor,
    isPageLight,
    isPageLight ? "#09090b" : "#fafafa"
  );

  // 1. Divider type
  if (type === "DIVIDER") {
    return (
      <div className="w-full flex items-center justify-center my-4">
        <div className={`w-full border-t ${isPageLight ? "border-black/10" : "border-white/10"}`} />
      </div>
    );
  }

  // 2. Section Header type
  if (type === "HEADER") {
    return (
      <div className="w-full text-center mt-5 mb-2">
        <span
          className="text-xs uppercase font-semibold tracking-wider opacity-75"
          style={{ color: pageTextColor || (isPageLight ? "#0f172a" : "#fafafa") }}
        >
          {title}
        </span>
      </div>
    );
  }

  // Telemetry helper: Beacon API
  const sendClickTelemetry = () => {
    if (typeof window !== "undefined" && navigator.sendBeacon) {
      try {
        const apiUrl = getApiBaseUrl();
        const payload = JSON.stringify({
          linkId: id,
          profileId,
          referrer: document.referrer || undefined,
        });
        const blob = new Blob([payload], { type: "application/json" });
        navigator.sendBeacon(`${apiUrl}/api/track/click`, blob);
      } catch {
        // Fire-and-forget telemetry should never block navigation
      }
    }
  };

  const isHub = type === "HUB" && Boolean(hubSlug) && Boolean(username);
  const hubPath =
    isHub && username && hubSlug
      ? `/${encodeURIComponent(username.replace(/^@/, "").toLowerCase())}/h/${encodeURIComponent(hubSlug)}`
      : null;
  const smartRoutePath =
    !isHub && hasSmartRouting && !isPasswordProtected && username
      ? `/r/${encodeURIComponent(username.replace(/^@/, "").toLowerCase())}/${encodeURIComponent(id)}`
      : null;
  const destination = isPasswordProtected
    ? "#"
    : hubPath || smartRoutePath || url || "#";
  const openSameTab = Boolean(hubPath) || isPasswordProtected;

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    // Check 18+ gate
    if (isAgeRestricted) {
      const isVerified =
        typeof window !== "undefined" &&
        sessionStorage.getItem("onelink_age_verified") === "true";
      if (!isVerified) {
        e.preventDefault();
        setShowAgeGate(true);
        return;
      }
    }

    // Check PIN / Password protection
    if (isPasswordProtected) {
      e.preventDefault();
      setShowPasswordModal(true);
      return;
    }

    // Direct / HUB / Smart-routed link click
    sendClickTelemetry();
  };

  const handleAgeConfirmed = () => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem("onelink_age_verified", "true");
    }
    setAgePassed(true);
    setShowAgeGate(false);

    if (isPasswordProtected && !embedUnlockedUrl) {
      setShowPasswordModal(true);
      return;
    }

    sendClickTelemetry();
    if (type !== "EMBED" && destination !== "#") {
      if (hubPath) {
        window.location.assign(hubPath);
      } else {
        window.open(destination, "_blank", "noopener,noreferrer");
      }
    }
  };

  const handleUnlockSuccess = (unlockedUrl: string) => {
    sendClickTelemetry();
    if (type === "EMBED") {
      setEmbedUnlockedUrl(unlockedUrl);
      return;
    }
    if (hubPath && !unlockedUrl) {
      window.location.assign(hubPath);
      return;
    }
    window.open(unlockedUrl || hubPath || "#", hubPath && !unlockedUrl ? "_self" : "_blank", "noopener,noreferrer");
  };

  // 2.5 Rich Interactive Media Embed Block (YouTube, Spotify, GitHub Repo)
  if (type === "EMBED") {
    const isEmbedLocked =
      (isAgeRestricted && !agePassed) || (isPasswordProtected && !embedUnlockedUrl);

    return (
      <>
        {isEmbedLocked ? (
          <button
            type="button"
            onClick={() => {
              if (isAgeRestricted && !agePassed) {
                setShowAgeGate(true);
                return;
              }
              if (isPasswordProtected && !embedUnlockedUrl) {
                setShowPasswordModal(true);
              }
            }}
            style={{
              ...buttonSurface.style,
              ...(isFeatured
                ? { boxShadow: getThemeSpotlightShadow(surface.accentColor) }
                : {}),
            }}
            className={`group relative flex items-center justify-between w-full ${
              compactList ? "min-h-12 px-3.5 py-2" : "min-h-14 px-4 py-3"
            } text-left tactile-press shadow-md shadow-black/20 hover:opacity-95 scroll-mt-16 focus-visible:outline-2 focus-visible:outline-offset-2 transition-all duration-150 cursor-pointer`}
          >
            <div className="flex items-center gap-3 min-w-0 pr-2">
              <div
                style={themePillStyle}
                className="w-8 h-8 rounded-full border flex items-center justify-center shrink-0"
              >
                {isPasswordProtected ? (
                  <Lock className="w-4 h-4" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0">
                <span className="text-sm md:text-base font-medium truncate block">
                  {title}
                </span>
                <span className="text-[11px] font-mono opacity-75 block truncate">
                  {isPasswordProtected ? "PIN Protected Media" : "18+ Restricted Media"}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {badge && (
                <span
                  style={themePillStyle}
                  className="px-2 py-0.5 rounded-full border text-[10px] font-mono font-bold uppercase tracking-wider shrink-0"
                >
                  {badge}
                </span>
              )}
              {isPasswordProtected && (
                <span
                  style={themePillStyle}
                  className="flex items-center gap-1 px-1.5 py-0.5 rounded border text-[11px] font-medium"
                  title="Protected with PIN"
                >
                  <Lock className="w-3 h-3" />
                  <span className="hidden sm:inline">PIN</span>
                </span>
              )}
              {isAgeRestricted && (
                <span
                  style={themePillStyle}
                  className="flex items-center gap-1 px-1.5 py-0.5 rounded border text-[11px] font-bold"
                  title="18+ Content"
                >
                  <ShieldAlert className="w-3 h-3" />
                  <span>18+</span>
                </span>
              )}
              <span
                style={themePillStyle}
                className="px-2.5 py-1 rounded-full border text-[11px] font-semibold"
              >
                Unlock Media
              </span>
            </div>
          </button>
        ) : (
          <EmbedBlock
            id={id}
            title={title}
            url={embedUnlockedUrl || url}
            content={content}
            badge={badge}
            isFeatured={isFeatured}
            countdownLabel={countdownLabel}
            isPageLight={isPageLight}
            btnStyle={btnStyle}
            btnColor={btnColor}
            btnTextColor={buttonSurface.effectiveTextColor}
            btnRadius={btnRadius}
            accentColor={surface.accentColor}
            cardStyle={surface.cardStyle}
            compact={compactList}
            onInteract={sendClickTelemetry}
          />
        )}

        <AgeGateModal
          isOpen={showAgeGate}
          onClose={() => setShowAgeGate(false)}
          linkTitle={title}
          onConfirm={handleAgeConfirmed}
        />

        <ProtectedLinkModal
          isOpen={showPasswordModal}
          onClose={() => setShowPasswordModal(false)}
          linkId={id}
          linkTitle={title}
          onSuccess={handleUnlockSuccess}
        />
      </>
    );
  }

  // 3. Donation / Tip Block
  if (type === "DONATION") {
    return (
      <>
        <a
          href={destination}
          target={isPasswordProtected ? undefined : "_blank"}
          rel="noopener noreferrer"
          onClick={handleLinkClick}
          style={{
            ...buttonSurface.style,
            borderColor:
              hexToRgba(surface.accentColor, 0.36) ||
              buttonSurface.style.borderColor,
            ...(isFeatured
              ? { boxShadow: getThemeSpotlightShadow(surface.accentColor) }
              : {}),
          }}
          className={`group relative flex items-center justify-between w-full ${
            compactList ? "min-h-12 px-3.5 py-2" : "min-h-14 px-4 py-3"
          } text-left transition-all duration-150 tactile-press shadow-md hover:opacity-95 scroll-mt-16 focus-visible:outline-2 focus-visible:outline-offset-2`}
        >
          <div className="flex items-center gap-3 min-w-0 pr-2">
            <div
              style={themePillStyle}
              className="w-8 h-8 rounded-full border flex items-center justify-center shrink-0"
            >
              <Coffee className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className="text-sm md:text-base font-semibold truncate"
                  style={{ color: buttonSurface.effectiveTextColor }}
                >
                  {title}
                </span>
                <span
                  style={themePillStyle}
                  className="text-[10px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border"
                >
                  Tip
                </span>
              </div>
              {!compactList && (
                <p
                  className="text-[11px] truncate opacity-75"
                  style={{ color: buttonSurface.effectiveTextColor }}
                >
                  Support creator directly (0% platform fee)
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {badge && (
              <span
                style={themePillStyle}
                className="px-2 py-0.5 rounded-full border text-[10px] font-mono font-bold uppercase tracking-wider shrink-0"
              >
                {badge}
              </span>
            )}
            {isPasswordProtected && (
              <span
                style={themePillStyle}
                className="p-1 rounded-full border"
                title="PIN Required"
              >
                <Lock className="w-3.5 h-3.5" />
              </span>
            )}
            {isAgeRestricted && (
              <span
                style={themePillStyle}
                className="px-1.5 py-0.5 rounded border text-[10px] font-bold"
                title="18+ Only"
              >
                18+
              </span>
            )}
            <span
              style={themePillStyle}
              className="px-2.5 py-1 rounded-full border text-xs font-semibold transition-all"
            >
              Tip
            </span>
          </div>
        </a>

        {/* Modals for Gated Content */}
        <AgeGateModal
          isOpen={showAgeGate}
          onClose={() => setShowAgeGate(false)}
          linkTitle={title}
          onConfirm={handleAgeConfirmed}
        />

        <ProtectedLinkModal
          isOpen={showPasswordModal}
          onClose={() => setShowPasswordModal(false)}
          linkId={id}
          linkTitle={title}
          onSuccess={handleUnlockSuccess}
        />
      </>
    );
  }

  // 4. Note / Announcement Block
  if (type === "NOTE") {
    const noteBody = content || url || "";
    return (
      <>
        <button
          type="button"
          onClick={() => {
            sendClickTelemetry();
            setShowNoteModal(true);
          }}
          style={{
            ...buttonSurface.style,
            borderColor:
              hexToRgba(surface.accentColor, 0.32) ||
              buttonSurface.style.borderColor,
            ...(isFeatured
              ? { boxShadow: getThemeSpotlightShadow(surface.accentColor) }
              : {}),
          }}
          className={`group relative flex items-center justify-between w-full ${
            compactList ? "min-h-12 px-3.5 py-2" : "min-h-14 px-4 py-3"
          } text-left transition-all duration-150 tactile-press shadow-md hover:opacity-95 scroll-mt-16 focus-visible:outline-2 focus-visible:outline-offset-2 cursor-pointer`}
        >
          <div className="flex items-center gap-3 min-w-0 pr-2">
            <div
              style={themePillStyle}
              className="w-8 h-8 rounded-full border flex items-center justify-center shrink-0"
            >
              <StickyNote className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span
                className="text-sm md:text-base font-semibold truncate block"
                style={{ color: buttonSurface.effectiveTextColor }}
              >
                {title}
              </span>
              {!compactList && (
                <p
                  className="text-[11px] truncate opacity-75"
                  style={{ color: buttonSurface.effectiveTextColor }}
                >
                  Tap to read creator note
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              style={themePillStyle}
              className="px-2.5 py-0.5 rounded-full border text-[10px] font-mono font-bold uppercase tracking-wider transition-all"
            >
              Note
            </span>
          </div>
        </button>

        {showNoteModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
            <div className="w-full max-w-sm bg-zinc-900 border border-white/10 rounded-2xl p-5 sm:p-6 text-white shadow-2xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <div className="flex items-center space-x-2.5">
                  <div
                    style={pagePillStyle}
                    className="w-8 h-8 rounded-full border flex items-center justify-center"
                  >
                    <StickyNote className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white leading-tight">
                      {title}
                    </h3>
                    <span className="text-[10px] font-mono text-zinc-400">
                      Creator Note
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setShowNoteModal(false);
                    setCopiedNote(false);
                  }}
                  className="w-7 h-7 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
                >
                  ✕
                </button>
              </div>

              {/* Note Content */}
              <div className="max-h-60 overflow-y-auto p-4 rounded-xl bg-black/50 border border-white/5 font-sans text-xs sm:text-sm text-zinc-200 leading-relaxed whitespace-pre-wrap select-text custom-scrollbar">
                {noteBody || "(Empty note content)"}
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-between pt-1">
                <span className="text-[10px] font-mono text-zinc-500">
                  {noteBody.split(/\s+/).filter(Boolean).length} words
                </span>
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (noteBody) {
                        navigator.clipboard.writeText(noteBody);
                        setCopiedNote(true);
                        setTimeout(() => setCopiedNote(false), 2000);
                      }
                    }}
                    className="px-3 py-1.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-mono flex items-center space-x-1.5 transition-all"
                  >
                    {copiedNote ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedNote ? "Copied!" : "Copy Note"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowNoteModal(false);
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
      </>
    );
  }

  // 5. Standard Link / HUB Micro-Landing with Security, Kinetic Mode, Bento & Age Indicators
  const isKineticMode = surface.cardStyle === "KINETIC_SLASH";
  const hubSubLinksCount = Array.isArray(hubConfig?.subLinks)
    ? hubConfig.subLinks.length
    : 0;
  const hubCoverUrl =
    isHub && hubConfig?.coverImageUrl && !thumbnailUrl
      ? hubConfig.coverImageUrl
      : thumbnailUrl && !thumbnailUrl.startsWith("icon:")
        ? thumbnailUrl
        : null;
  const subtitleText =
    isHub
      ? hubConfig?.eyebrow || hubConfig?.summary || (hubSubLinksCount > 0 ? `${hubSubLinksCount} curated resources` : "Open micro-landing")
      : bentoCard && category
        ? category
        : null;

  const triggerGatedFlow = () => {
    if (isAgeRestricted) {
      const isVerified =
        typeof window !== "undefined" &&
        sessionStorage.getItem("onelink_age_verified") === "true";
      if (!isVerified) {
        setShowAgeGate(true);
        return;
      }
    }
    if (isPasswordProtected) {
      setShowPasswordModal(true);
      return;
    }
    sendClickTelemetry();
    if (hubPath) {
      window.location.assign(hubPath);
    } else if (destination !== "#") {
      window.open(destination, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <>
      {(isKineticMode || teaserEnabledEverywhere) && (isPasswordProtected || isAgeRestricted) ? (
        <BlurredGatedTeaser
          title={title}
          thumbnailUrl={thumbnailUrl}
          isPasswordProtected={isPasswordProtected}
          isAgeRestricted={isAgeRestricted}
          accentColor={surface.accentColor}
          tint={teaserTint}
          kineticMode={isKineticMode}
          pageBgColor={pageBgColor}
          isPageLight={isPageLight}
          onUnlockClick={triggerGatedFlow}
        />
      ) : isKineticMode ? (
        <KineticSlashCard
          title={title}
          url={url || null}
          href={destination}
          thumbnailUrl={hubCoverUrl || thumbnailUrl}
          badge={badge || (isHub ? "HUB" : undefined)}
          isFeatured={isFeatured}
          countdownLabel={countdownLabel}
          accentColor={surface.accentColor}
          surfaceStyle={buttonSurface.style}
          textColor={buttonSurface.effectiveTextColor}
          isEffectiveBtnLight={isEffectiveBtnLight}
          cardIndex={cardIndex}
          compact={compactList}
          scrollAutoActivate={scrollAutoActivate}
          targetBlank={!openSameTab}
          actionLabel={isHub ? "Explore Hub" : "Open"}
          onClick={handleLinkClick}
        />
      ) : bentoCard ? (
        <a
          href={destination}
          target={openSameTab ? undefined : "_blank"}
          rel={openSameTab ? undefined : "noopener noreferrer"}
          onClick={handleLinkClick}
          style={{
            ...buttonSurface.style,
            ...(isFeatured
              ? { boxShadow: getThemeSpotlightShadow(surface.accentColor) }
              : {}),
          }}
          className="group relative flex flex-col justify-between w-full h-full min-h-36 p-4 tactile-press shadow-md shadow-black/20 hover:opacity-95 scroll-mt-16 focus-visible:outline-2 focus-visible:outline-offset-2 transition-all duration-150 overflow-hidden"
        >
          {isHub && hubCoverUrl && colSpan === 2 && (
            <div className="w-full h-24 rounded-xl overflow-hidden mb-3 border border-white/10 bg-black/20 shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={hubCoverUrl}
                alt={title}
                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
              />
            </div>
          )}

          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              {hubCoverUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={hubCoverUrl}
                  alt=""
                  className="w-9 h-9 rounded-xl object-cover shrink-0 border border-white/15"
                />
              ) : (
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center text-current shrink-0 ${
                    isEffectiveBtnLight ? "bg-black/8" : "bg-white/10"
                  }`}
                >
                  {isHub ? (
                    <Layers className="w-4 h-4" />
                  ) : (
                    renderLinkIcon(thumbnailUrl, url, "w-4 h-4")
                  )}
                </div>
              )}
              <div className="min-w-0">
                {subtitleText && (
                  <span className="block text-[10px] font-mono uppercase tracking-wider opacity-65 truncate">
                    {subtitleText}
                  </span>
                )}
                <span className="block text-sm md:text-[15px] font-semibold leading-snug line-clamp-2">
                  {title}
                </span>
              </div>
            </div>

            <ChevronRight
              className="w-4 h-4 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all shrink-0 mt-0.5"
              style={{ color: buttonSurface.effectiveTextColor }}
            />
          </div>

          <div className="flex items-center flex-wrap gap-1.5 mt-3 pt-2 border-t border-white/10">
            {isHub && (
              <span
                style={themePillStyle}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-mono font-bold uppercase tracking-wider"
              >
                <Layers className="w-2.5 h-2.5" />
                <span>HUB{hubSubLinksCount > 0 ? ` · ${hubSubLinksCount}` : ""}</span>
              </span>
            )}
            {hasSmartRouting && (
              <span
                style={themePillStyle}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-mono font-semibold"
              >
                <GitBranch className="w-2.5 h-2.5" />
                <span>Smart</span>
              </span>
            )}
            {isFeatured && (
              <span
                style={themePillStyle}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-mono font-bold uppercase tracking-wider"
              >
                <Sparkles className="w-2.5 h-2.5" />
                <span>Spotlight</span>
              </span>
            )}
            {countdownLabel && (
              <span
                style={themePillStyle}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-mono font-semibold"
              >
                <Clock className="w-2.5 h-2.5" />
                <span>{countdownLabel}</span>
              </span>
            )}
            {badge && (
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider ${
                  isEffectiveBtnLight
                    ? "bg-black/10 border border-black/15 text-zinc-950"
                    : "bg-white/15 border border-white/20 text-white"
                }`}
              >
                {badge}
              </span>
            )}
            {Array.isArray(tags) &&
              tags.slice(0, 2).map((tag) => (
                <span
                  key={tag}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-mono opacity-75 ${
                    isEffectiveBtnLight ? "bg-black/8" : "bg-white/10"
                  }`}
                >
                  #{tag}
                </span>
              ))}
            {isPasswordProtected && (
              <span
                style={themePillStyle}
                className="flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-medium"
              >
                <Lock className="w-2.5 h-2.5" />
                <span>PIN</span>
              </span>
            )}
            {isAgeRestricted && (
              <span
                style={themePillStyle}
                className="flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-bold"
              >
                <ShieldAlert className="w-2.5 h-2.5" />
                <span>18+</span>
              </span>
            )}
          </div>
        </a>
      ) : (
        <a
          href={destination}
          target={openSameTab ? undefined : "_blank"}
          rel={openSameTab ? undefined : "noopener noreferrer"}
          onClick={handleLinkClick}
          style={{
            ...buttonSurface.style,
            ...(isFeatured
              ? { boxShadow: getThemeSpotlightShadow(surface.accentColor) }
              : {}),
          }}
          className={`group relative flex items-center justify-between w-full ${
            compactList ? "min-h-12 px-3.5 py-2" : "min-h-14 px-4 py-3"
          } tactile-press shadow-md shadow-black/20 hover:opacity-95 scroll-mt-16 focus-visible:outline-2 focus-visible:outline-offset-2 transition-all duration-150`}
        >
        <div className="flex items-center gap-3 min-w-0 pr-2">
          {hubCoverUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={hubCoverUrl}
              alt=""
              className={`${compactList ? "w-7 h-7" : "w-9 h-9"} rounded-full object-cover shrink-0`}
            />
          ) : (
            <div
              className={`${compactList ? "w-7 h-7" : "w-8 h-8"} rounded-full flex items-center justify-center text-current opacity-80 shrink-0 ${
                isEffectiveBtnLight ? "bg-black/8" : "bg-white/10"
              }`}
            >
              {isHub ? (
                <Layers className="w-4 h-4" />
              ) : (
                renderLinkIcon(thumbnailUrl, url, "w-4 h-4")
              )}
            </div>
          )}
          <div className="min-w-0">
            <span className={`${compactList ? "text-xs sm:text-sm" : "text-sm md:text-base"} font-medium leading-snug line-clamp-2 block`}>
              {title}
            </span>
            {isHub && !compactList && hubConfig?.eyebrow && (
              <span className="text-[11px] font-mono opacity-65 truncate block">
                {hubConfig.eyebrow}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isHub && (
            <span
              style={themePillStyle}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-mono font-bold uppercase tracking-wider shrink-0"
            >
              <Layers className="w-2.5 h-2.5" />
              <span>HUB</span>
            </span>
          )}
          {hasSmartRouting && !compactList && (
            <span
              style={themePillStyle}
              className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-mono font-semibold shrink-0"
              title="Adaptive Smart Routing"
            >
              <GitBranch className="w-2.5 h-2.5" />
              <span>Smart</span>
            </span>
          )}
          {isFeatured && (
            <span
              style={themePillStyle}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-mono font-bold uppercase tracking-wider shrink-0"
            >
              <Sparkles className="w-2.5 h-2.5" />
              <span>Spotlight</span>
            </span>
          )}
          {countdownLabel && (
            <span
              style={themePillStyle}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-mono font-semibold shrink-0"
              title="Time remaining before link expires"
            >
              <Clock className="w-2.5 h-2.5" />
              <span>{countdownLabel}</span>
            </span>
          )}
          {badge && (
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider shrink-0 ${
                isEffectiveBtnLight
                  ? "bg-black/10 border border-black/15 text-zinc-950"
                  : "bg-white/15 border border-white/20 text-white"
              }`}
            >
              {badge}
            </span>
          )}
          {isPasswordProtected && (
            <span
              style={themePillStyle}
              className="flex items-center gap-1 px-1.5 py-0.5 rounded border text-[11px] font-medium"
              title="Protected with PIN"
            >
              <Lock className="w-3 h-3" />
              <span className="hidden sm:inline">PIN</span>
            </span>
          )}

          {isAgeRestricted && (
            <span
              style={themePillStyle}
              className="flex items-center gap-1 px-1.5 py-0.5 rounded border text-[11px] font-bold"
              title="18+ Content"
            >
              <ShieldAlert className="w-3 h-3" />
              <span>18+</span>
            </span>
          )}

          <ChevronRight
            className="w-4 h-4 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all"
            style={{ color: buttonSurface.effectiveTextColor }}
          />
        </div>
      </a>
      )}

      {/* Modals for Gated Content */}
      <AgeGateModal
        isOpen={showAgeGate}
        onClose={() => setShowAgeGate(false)}
        linkTitle={title}
        onConfirm={handleAgeConfirmed}
        kineticMode={isKineticMode}
        accentColor={surface.accentColor}
      />

      <ProtectedLinkModal
        isOpen={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
        linkId={id}
        linkTitle={title}
        onSuccess={handleUnlockSuccess}
        kineticMode={isKineticMode}
        accentColor={surface.accentColor}
      />
    </>
  );
}
