"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Code2,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  Layers,
  Lock,
  Play,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import type { HubGalleryItem } from "@repo/shared";
import { getApiBaseUrl, type PublicHubResponse } from "@/lib/api-client";
import { parseEmbedUrl } from "@/lib/embed-parser";
import {
  getSubstrateBackgroundLayers,
  getSurfaceButtonStyle,
  resolveSurfaceTheme,
  suggestAccessibleTextColor,
} from "@/lib/theme-engine";
import { HeroArtworkBanner } from "./HeroArtworkBanner";
import { ShareButton } from "./ShareButton";
import { SocialIcon } from "./SocialIcon";
import { AgeGateModal } from "./AgeGateModal";
import { ProtectedLinkModal } from "./ProtectedLinkModal";
import { AmbientParticlesCanvas } from "@/components/fx/AmbientParticlesCanvas";
import { KineticSocialChips } from "@/components/fx/KineticSocialChips";

export interface HubMicroLandingViewProps {
  data: PublicHubResponse;
}

export function HubMicroLandingView({ data }: HubMicroLandingViewProps) {
  const { profile, hub } = data;
  const cleanUsername = profile.username.replace(/^@/, "").toLowerCase();
  const displayName = profile.title || `@${cleanUsername}`;

  const activeTheme = profile.customTheme || profile.theme;
  const surface = resolveSurfaceTheme({
    bgType: activeTheme?.bgType,
    bgValue: activeTheme?.bgValue,
    bgPattern: profile.customTheme?.bgPattern ?? profile.theme?.bgPattern,
    bgScrimOpacity: profile.customTheme?.bgScrimOpacity,
    bgBlur: profile.customTheme?.bgBlur,
    cardStyle: profile.customTheme?.cardStyle,
    heroArtwork: profile.customTheme?.heroArtwork,
    accentColor: profile.customTheme?.accentColor,
    particleEffect: profile.customTheme?.particleEffect,
    titleEffect: profile.customTheme?.titleEffect,
    heroStyle: profile.customTheme?.heroStyle,
    heroBannerUrl: profile.customTheme?.heroBannerUrl,
    socialStyle: profile.customTheme?.socialStyle,
    scrollAutoActivate: profile.customTheme?.scrollAutoActivate,
    stickyMobileBar: profile.customTheme?.stickyMobileBar,
    textColor: activeTheme?.textColor,
    btnStyle: activeTheme?.btnStyle,
    btnColor: activeTheme?.btnColor,
    btnTextColor: activeTheme?.btnTextColor,
    btnRadius:
      profile.customTheme?.btnRadius ??
      (activeTheme?.btnStyle === "ROUNDED" ? 9999 : 12),
    fontFamily: activeTheme?.fontFamily,
  });

  const bgLayers = getSubstrateBackgroundLayers({
    bgType: activeTheme?.bgType,
    bgValue: surface.bgValue,
    bgPattern: surface.bgPattern,
    bgScrimOpacity: surface.bgScrimOpacity,
    bgBlur: surface.bgBlur,
    accentColor: surface.accentColor,
    btnColor: surface.btnColor,
  });

  const buttonSurface = getSurfaceButtonStyle({
    bgValue: surface.bgValue,
    btnStyle: surface.btnStyle,
    btnColor: surface.btnColor,
    btnTextColor: surface.btnTextColor,
    btnRadius: surface.btnRadius,
    cardStyle: surface.cardStyle,
    accentColor: surface.accentColor,
    textColor: surface.textColor,
  });

  const isPageLight = surface.isPageLight;
  const accentText = suggestAccessibleTextColor(surface.accentColor);
  const hubConfig = hub.hubConfig ?? null;

  const [ageVerified, setAgeVerified] = useState(false);
  const [showAgeModal, setShowAgeModal] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [unlockedUrl, setUnlockedUrl] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [lightboxItem, setLightboxItem] = useState<HubGalleryItem | null>(null);

  useEffect(() => {
    if (!hub.isAgeRestricted) return;
    const timer = setTimeout(() => {
      if (
        typeof window !== "undefined" &&
        sessionStorage.getItem("onelink_age_verified") === "true"
      ) {
        setAgeVerified(true);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [hub.isAgeRestricted]);

  useEffect(() => {
    if (!lightboxItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxItem(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxItem]);

  const sendClickTelemetry = () => {
    if (typeof window !== "undefined" && navigator.sendBeacon) {
      try {
        const apiUrl = getApiBaseUrl();
        const payload = JSON.stringify({
          linkId: hub.id,
          profileId: profile.id,
          referrer: document.referrer || undefined,
        });
        const blob = new Blob([payload], { type: "application/json" });
        navigator.sendBeacon(`${apiUrl}/api/track/click`, blob);
      } catch {
        // Ignore telemetry error
      }
    }
  };

  const parsedYoutube = hubConfig?.youtubeUrl
    ? parseEmbedUrl(hubConfig.youtubeUrl)
    : null;
  const youtubeEmbed =
    parsedYoutube && parsedYoutube.provider === "youtube" ? parsedYoutube : null;

  const effectivePrimaryUrl = unlockedUrl || hub.url || null;
  const isBlockedByAge = Boolean(hub.isAgeRestricted) && !ageVerified;
  const isBlockedByPin = Boolean(hub.isPasswordProtected) && !unlockedUrl;

  const handleCopyCode = async () => {
    if (!hubConfig?.codeText) return;
    try {
      await navigator.clipboard.writeText(hubConfig.codeText);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div
      style={{
        ...bgLayers.containerStyle,
        color: surface.textColor,
        fontFamily: surface.fontFamily,
      }}
      className="relative min-h-screen flex flex-col justify-between overflow-x-clip transition-colors duration-300"
    >
      {(bgLayers.wallpaperStyle || bgLayers.scrimStyle || bgLayers.patternStyle) && (
        <div
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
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

      {surface.particleEffect !== "NONE" && (
        <AmbientParticlesCanvas
          mode={surface.particleEffect}
          accentColor={surface.accentColor}
          isLight={isPageLight}
        />
      )}

      {/* Top Sticky Bar */}
      <header
        className={`sticky top-0 z-40 backdrop-blur-md ${
          isPageLight
            ? "bg-white/75 border-b border-black/10"
            : "bg-black/25 border-b border-white/10"
        }`}
      >
        <div className="flex items-center justify-between w-full max-w-3xl mx-auto px-4 py-3 gap-3">
          <Link
            href={`/${cleanUsername}`}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
              isPageLight
                ? "bg-black/5 border-black/10 text-zinc-900 hover:bg-black/10"
                : "bg-white/5 border-white/10 text-zinc-200 hover:bg-white/10 hover:text-white"
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to @{cleanUsername}</span>
          </Link>

          <div className="flex items-center gap-2 min-w-0">
            {profile.avatarUrl && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={profile.avatarUrl}
                alt={displayName}
                className="w-6 h-6 rounded-full object-cover ring-1 ring-white/20 shrink-0 hidden sm:block"
              />
            )}
            <span className="text-xs font-mono opacity-75 truncate hidden sm:inline">
              /h/{hub.hubSlug}
            </span>
          </div>

          <ShareButton
            title={`${hub.title} | ${displayName}`}
            username={cleanUsername}
            isPageLight={isPageLight}
          />
        </div>
      </header>

      {/* Main HUB Body */}
      <main className="relative z-10 flex-1 w-full max-w-3xl mx-auto px-4 py-8 sm:py-10 space-y-6">
        {isBlockedByAge ? (
          <section
            className={`p-6 sm:p-8 rounded-3xl border backdrop-blur-md text-center space-y-4 ${
              isPageLight
                ? "bg-white/85 border-black/10 text-zinc-900"
                : "bg-zinc-900/75 border-white/10 text-white"
            }`}
          >
            <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 mx-auto">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-400 text-[11px] font-mono font-bold uppercase">
                18+ Age-Restricted HUB
              </span>
              <h1 className="text-xl sm:text-2xl font-bold">{hub.title}</h1>
              <p className="text-xs sm:text-sm opacity-75 max-w-md mx-auto">
                Verify that you are at least 18 years old to unlock this creator micro-landing page.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAgeModal(true)}
              className="px-5 py-2.5 rounded-full bg-rose-500 hover:bg-rose-600 text-white text-xs font-semibold shadow-lg cursor-pointer transition-all"
            >
              Verify Age (18+)
            </button>
          </section>
        ) : isBlockedByPin ? (
          <section
            className={`p-6 sm:p-8 rounded-3xl border backdrop-blur-md text-center space-y-4 ${
              isPageLight
                ? "bg-white/85 border-black/10 text-zinc-900"
                : "bg-zinc-900/75 border-white/10 text-white"
            }`}
          >
            <div className="w-12 h-12 rounded-2xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400 mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-purple-500/15 border border-purple-500/30 text-purple-300 text-[11px] font-mono font-bold uppercase">
                PIN Protected HUB
              </span>
              <h1 className="text-xl sm:text-2xl font-bold">{hub.title}</h1>
              <p className="text-xs sm:text-sm opacity-75 max-w-md mx-auto">
                This micro-landing destination is locked by @{cleanUsername}. Enter the access PIN to continue.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowPinModal(true)}
              className="px-5 py-2.5 rounded-full bg-purple-500 hover:bg-purple-600 text-white text-xs font-semibold shadow-lg cursor-pointer transition-all"
            >
              Enter PIN Code
            </button>
          </section>
        ) : (
          <>
            {/* HUB Hero Card */}
            <section
              className={`rounded-3xl border backdrop-blur-md overflow-hidden shadow-xl ${
                isPageLight
                  ? "bg-white/80 border-black/10"
                  : "bg-black/45 border-white/10"
              }`}
            >
              {hubConfig?.coverImageUrl && (
                <div className="w-full h-48 sm:h-64 overflow-hidden bg-black/30 border-b border-white/10">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={hubConfig.coverImageUrl}
                    alt={hub.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div className="p-6 sm:p-8 space-y-5">
                {hubConfig?.heroArtwork && hubConfig.heroArtwork !== "none" && (
                  <HeroArtworkBanner
                    artworkId={hubConfig.heroArtwork}
                    accentColor={surface.accentColor}
                    secondaryColor={surface.textColor}
                    isLight={isPageLight}
                    uid={`hub-${hub.id}`}
                    className="w-full h-24 rounded-2xl border"
                  />
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <span
                    style={{
                      backgroundColor: surface.accentColor,
                      color: accentText,
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold uppercase tracking-wider"
                  >
                    <Layers className="w-3 h-3" />
                    <span>{hubConfig?.eyebrow || "HUB Micro-Landing"}</span>
                  </span>
                  {hub.isFeatured && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[10px] font-mono font-bold uppercase">
                      <Sparkles className="w-3 h-3" />
                      <span>Featured</span>
                    </span>
                  )}
                  {hub.category && (
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono ${
                        isPageLight
                          ? "bg-black/8 text-zinc-800"
                          : "bg-white/10 text-zinc-200"
                      }`}
                    >
                      {hub.category}
                    </span>
                  )}
                  {Array.isArray(hub.tags) &&
                    hub.tags.map((tag) => (
                      <span
                        key={tag}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-mono opacity-75 ${
                          isPageLight ? "bg-black/6" : "bg-white/8"
                        }`}
                      >
                        #{tag}
                      </span>
                    ))}
                </div>

                <div className="space-y-3">
                  <h1 className="text-2xl sm:text-4xl font-bold tracking-tight leading-tight">
                    {hub.title}
                  </h1>
                  {hubConfig?.summary && (
                    <p className="text-sm sm:text-base leading-relaxed opacity-80 whitespace-pre-line">
                      {hubConfig.summary}
                    </p>
                  )}
                </div>

                {effectivePrimaryUrl && (
                  <div className="pt-1">
                    <a
                      href={effectivePrimaryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={sendClickTelemetry}
                      style={{
                        backgroundColor: surface.accentColor,
                        color: accentText,
                      }}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold shadow-lg hover:brightness-110 active:scale-95 transition-all"
                    >
                      <span>Open Main Destination</span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                )}
              </div>
            </section>

            {/* Sub-Links Stack */}
            {hubConfig?.subLinks && hubConfig.subLinks.length > 0 && (
              <section aria-label="HUB Resources" className="space-y-3">
                <h2 className="text-xs font-mono uppercase tracking-wider opacity-70 px-1">
                  Curated Resources ({hubConfig.subLinks.length})
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {hubConfig.subLinks.map((sub) => {
                    const variant = sub.variant || "secondary";
                    const inlineStyle: React.CSSProperties =
                      variant === "primary"
                        ? {
                            backgroundColor: surface.accentColor,
                            color: accentText,
                            borderColor: surface.accentColor,
                            borderRadius: surface.btnRadius,
                          }
                        : variant === "outline"
                          ? {
                              backgroundColor: "transparent",
                              color: surface.textColor,
                              borderColor: isPageLight
                                ? "rgba(15, 23, 42, 0.28)"
                                : "rgba(255, 255, 255, 0.25)",
                              borderRadius: surface.btnRadius,
                            }
                          : buttonSurface.style;

                    return (
                      <a
                        key={sub.id}
                        href={sub.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={sendClickTelemetry}
                        style={inlineStyle}
                        className="group flex items-center justify-between gap-3 p-4 border shadow-md hover:opacity-95 transition-all tactile-press"
                      >
                        <div className="min-w-0">
                          <span className="text-sm font-semibold block truncate">
                            {sub.label}
                          </span>
                          {sub.sublabel && (
                            <span className="text-xs opacity-75 block truncate mt-0.5">
                              {sub.sublabel}
                            </span>
                          )}
                        </div>
                        <ArrowUpRight className="w-4 h-4 opacity-70 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                      </a>
                    );
                  })}
                </div>
              </section>
            )}

            {/* YouTube Facade Block */}
            {youtubeEmbed && (
              <section
                aria-label="Featured Video"
                className={`rounded-3xl border overflow-hidden shadow-lg ${
                  isPageLight
                    ? "bg-white/80 border-black/10"
                    : "bg-black/45 border-white/10"
                }`}
              >
                <div className="aspect-video w-full relative bg-black">
                  {videoPlaying ? (
                    <iframe
                      src={`${youtubeEmbed.embedUrl}?autoplay=1`}
                      title={hub.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full h-full border-0"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        sendClickTelemetry();
                        setVideoPlaying(true);
                      }}
                      className="group relative w-full h-full flex items-center justify-center cursor-pointer overflow-hidden"
                      aria-label="Play embedded video"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={youtubeEmbed.thumbnailUrl}
                        alt={hub.title}
                        className="w-full h-full object-cover opacity-85 group-hover:scale-[1.02] transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-black/35 group-hover:bg-black/25 transition-colors flex items-center justify-center">
                        <span
                          style={{
                            backgroundColor: surface.accentColor,
                            color: accentText,
                          }}
                          className="w-16 h-16 rounded-full flex items-center justify-center shadow-2xl group-hover:scale-105 transition-transform"
                        >
                          <Play className="w-7 h-7 fill-current ml-0.5" />
                        </span>
                      </div>
                    </button>
                  )}
                </div>
              </section>
            )}

            {/* Copyable Code Snippet */}
            {hubConfig?.codeText && hubConfig.codeText.trim().length > 0 && (
              <section
                aria-label="Code Snippet"
                className="rounded-3xl border border-white/10 bg-[#0d0d11]/90 text-zinc-100 overflow-hidden shadow-lg"
              >
                <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-white/[0.03]">
                  <div className="flex items-center gap-2 text-xs font-mono">
                    <Code2 className="w-4 h-4 text-emerald-400" />
                    <span className="font-semibold">
                      {hubConfig.codeTitle || "Snippet"}
                    </span>
                    {hubConfig.codeLanguage && (
                      <span className="px-2 py-0.5 rounded bg-white/10 text-[10px] text-zinc-300 uppercase">
                        {hubConfig.codeLanguage}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-800 hover:bg-zinc-700 text-xs font-mono text-zinc-200 cursor-pointer transition-colors"
                  >
                    {copiedCode ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedCode ? "Copied" : "Copy"}</span>
                  </button>
                </div>
                <pre className="p-4 text-xs sm:text-sm font-mono overflow-x-auto leading-relaxed custom-scrollbar select-text">
                  <code>{hubConfig.codeText}</code>
                </pre>
              </section>
            )}

            {/* Image Gallery Grid */}
            {hubConfig?.gallery && hubConfig.gallery.length > 0 && (
              <section aria-label="Visual Gallery" className="space-y-3">
                <h2 className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider opacity-70 px-1">
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Gallery ({hubConfig.gallery.length})</span>
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {hubConfig.gallery.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setLightboxItem(item)}
                      className={`group text-left rounded-2xl border overflow-hidden transition-all cursor-pointer ${
                        isPageLight
                          ? "bg-white/75 border-black/10 hover:border-black/30"
                          : "bg-black/40 border-white/10 hover:border-white/30"
                      }`}
                    >
                      <div className="aspect-video w-full overflow-hidden bg-black/30">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.imageUrl}
                          alt={item.caption || hub.title}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        />
                      </div>
                      {item.caption && (
                        <p className="px-3.5 py-2.5 text-xs opacity-80 truncate">
                          {item.caption}
                        </p>
                      )}
                    </button>
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        {/* Creator Attribution Card */}
        {profile.socialLinks && profile.socialLinks.length > 0 && (
          <section className="pt-4 flex flex-col items-center gap-3 text-center">
            {surface.socialStyle === "KINETIC_STATIC" ||
            surface.socialStyle === "KINETIC_WAVE" ? (
              <KineticSocialChips
                socials={profile.socialLinks}
                mode={surface.socialStyle}
                accentColor={surface.accentColor}
                isPageLight={isPageLight}
              />
            ) : (
              <div className="flex items-center justify-center flex-wrap gap-3">
                {profile.socialLinks.map((social) => (
                  <SocialIcon
                    key={social.id}
                    platform={social.platform}
                    url={social.url}
                    isPageLight={isPageLight}
                  />
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {!profile.removeBranding && (
        <footer
          className={`relative z-10 w-full border-t py-6 px-4 text-center text-xs ${
            isPageLight ? "border-black/10 text-zinc-600" : "border-white/10 text-zinc-500"
          }`}
        >
          <Link href="/" className="font-semibold hover:underline">
            Powered by OneLink
          </Link>
        </footer>
      )}

      {/* Lightbox Modal */}
      {lightboxItem && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxItem(null)}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full space-y-3"
          >
            <button
              type="button"
              onClick={() => setLightboxItem(null)}
              aria-label="Close lightbox"
              className="absolute -top-11 right-0 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightboxItem.imageUrl}
              alt={lightboxItem.caption || hub.title}
              className="w-full max-h-[80vh] object-contain rounded-2xl border border-white/10 bg-black"
            />
            {lightboxItem.caption && (
              <p className="text-center text-sm text-zinc-200">{lightboxItem.caption}</p>
            )}
          </div>
        </div>
      )}

      <AgeGateModal
        isOpen={showAgeModal}
        onClose={() => setShowAgeModal(false)}
        linkTitle={hub.title}
        onConfirm={() => {
          if (typeof window !== "undefined") {
            sessionStorage.setItem("onelink_age_verified", "true");
          }
          setAgeVerified(true);
          setShowAgeModal(false);
        }}
        kineticMode={surface.cardStyle === "KINETIC_SLASH"}
        accentColor={surface.accentColor}
      />

      <ProtectedLinkModal
        isOpen={showPinModal}
        onClose={() => setShowPinModal(false)}
        linkId={hub.id}
        linkTitle={hub.title}
        onSuccess={(resolvedUrl) => {
          setUnlockedUrl(resolvedUrl || `/${cleanUsername}`);
          if (resolvedUrl && resolvedUrl.startsWith("http")) {
            window.open(resolvedUrl, "_blank", "noopener,noreferrer");
          }
        }}
        kineticMode={surface.cardStyle === "KINETIC_SLASH"}
        accentColor={surface.accentColor}
      />
    </div>
  );
}
