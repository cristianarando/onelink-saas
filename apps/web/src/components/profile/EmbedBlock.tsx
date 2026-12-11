"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  GitFork,
  Music,
  Play,
  Sparkles,
  Star,
  Code2,
} from "lucide-react";
import { parseEmbedDisplayMode, parseEmbedUrl } from "@/lib/embed-parser";
import {
  getThemeAccentPillStyle,
  getThemeSpotlightShadow,
  hexToRgba,
  isLightColor,
} from "@/lib/theme-engine";

interface GithubRepoInfo {
  fullName: string;
  description: string | null;
  language: string | null;
  stars: number;
  forks: number;
}

interface EmbedBlockProps {
  id: string;
  title: string;
  url: string | null;
  content?: string | null;
  badge?: string | null;
  isFeatured?: boolean;
  countdownLabel?: string | null;
  isPageLight: boolean;
  btnStyle?: string;
  btnColor?: string;
  btnTextColor?: string;
  btnRadius?: number;
  accentColor?: string;
  cardStyle?: string;
  compact?: boolean;
  onInteract?: () => void;
  compactPreview?: boolean;
}

export function EmbedBlock({
  title,
  url,
  content,
  badge,
  isFeatured = false,
  countdownLabel,
  isPageLight,
  btnColor = "#18181b",
  btnTextColor = "#fafafa",
  btnRadius = 16,
  accentColor,
  cardStyle = "DEFAULT",
  compact = false,
  onInteract,
  compactPreview = false,
}: EmbedBlockProps) {
  const pathname = usePathname();
  const displayMode = parseEmbedDisplayMode(content);
  const parsed = parseEmbedUrl(url);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const lastPathnameRef = useRef<string | null>(pathname);
  const [overrideExpanded, setOverrideExpanded] = useState<{ mode: string; value: boolean } | null>(
    null
  );
  const isExpanded =
    overrideExpanded && overrideExpanded.mode === displayMode
      ? overrideExpanded.value
      : !compact && displayMode === "inline";
  const [ytActive, setYtActive] = useState(false);
  const [spotifyActive, setSpotifyActive] = useState(false);
  const [repoInfo, setRepoInfo] = useState<GithubRepoInfo | null>(null);

  useEffect(() => {
    const stopEmbedMedia = () => {
      const frame = iframeRef.current;
      if (frame) {
        try {
          frame.src = "about:blank";
        } catch {
          // Ignore iframe teardown errors
        }
      }
    };

    if (lastPathnameRef.current !== pathname) {
      lastPathnameRef.current = pathname;
      stopEmbedMedia();
      const resetTimer = window.setTimeout(() => {
        setYtActive(false);
        setSpotifyActive(false);
      }, 0);
      return () => {
        window.clearTimeout(resetTimer);
        stopEmbedMedia();
      };
    }

    return () => {
      stopEmbedMedia();
    };
  }, [pathname]);

  const ghOwner = parsed.provider === "github" ? parsed.owner : "";
  const ghRepo = parsed.provider === "github" ? parsed.repo : "";

  useEffect(() => {
    if (parsed.provider !== "github" || !ghOwner || !ghRepo) return;
    let active = true;
    const cacheKey = `gh_repo_${ghOwner}_${ghRepo}`;

    Promise.resolve()
      .then(() => {
        if (!active) return null;
        try {
          const cached = sessionStorage.getItem(cacheKey);
          if (cached) {
            return JSON.parse(cached) as GithubRepoInfo;
          }
        } catch {
          // Ignore storage read errors
        }
        return null;
      })
      .then((cachedInfo) => {
        if (!active) return;
        if (cachedInfo) {
          setRepoInfo(cachedInfo);
          return;
        }
        return fetch(`https://api.github.com/repos/${ghOwner}/${ghRepo}`, {
          headers: { Accept: "application/vnd.github+json" },
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (!active || !data) return;
            const info: GithubRepoInfo = {
              fullName: data.full_name || `${ghOwner}/${ghRepo}`,
              description: data.description || null,
              language: data.language || null,
              stars: typeof data.stargazers_count === "number" ? data.stargazers_count : 0,
              forks: typeof data.forks_count === "number" ? data.forks_count : 0,
            };
            setRepoInfo(info);
            try {
              sessionStorage.setItem(cacheKey, JSON.stringify(info));
            } catch {
              // Ignore cache write failures
            }
          });
      })
      .catch(() => {
        // Offline/rate-limited fallback renders static card
      });

    return () => {
      active = false;
    };
  }, [parsed.provider, ghOwner, ghRepo]);

  const providerMeta =
    parsed.provider === "youtube"
      ? { label: "YouTube", icon: Play }
      : parsed.provider === "spotify"
        ? { label: "Spotify", icon: Music }
        : parsed.provider === "github"
          ? { label: "GitHub Repo", icon: Code2 }
          : { label: "Media", icon: ExternalLink };

  const ProviderIcon = providerMeta.icon;
  const resolvedTitle =
    parsed.provider === "youtube" &&
    (!title.trim() || /^(video|youtube|embed)$/i.test(title.trim()))
      ? "Watch video"
      : title;
  const isKinetic = (cardStyle || "DEFAULT").toUpperCase() === "KINETIC_SLASH";
  const resolvedRadius = Math.min(Math.max(btnRadius, 2), 20);
  const hasExplicitSurface =
    Boolean(btnColor) && !btnColor.trim().toLowerCase().startsWith("rgba");
  const isSurfaceLight = hasExplicitSurface ? isLightColor(btnColor) : isPageLight;
  const resolvedAccent =
    accentColor?.trim() || (isSurfaceLight ? "#09090b" : "#fafafa");
  const pillStyle = getThemeAccentPillStyle(
    resolvedAccent,
    isSurfaceLight,
    btnTextColor
  );

  const cardSurfaceClass = isSurfaceLight
    ? "bg-white/95 border border-black/15 text-zinc-950 shadow-sm"
    : "bg-zinc-900/90 border border-white/12 text-white shadow-lg";

  const containerStyle: React.CSSProperties = {
    borderRadius: `${isKinetic ? Math.min(resolvedRadius, 6) : resolvedRadius}px`,
    ...(hasExplicitSurface
      ? {
          backgroundColor: btnColor,
          color: btnTextColor,
          border: isSurfaceLight
            ? "1px solid rgba(15, 23, 42, 0.14)"
            : "1px solid rgba(255, 255, 255, 0.12)",
        }
      : {}),
    ...(isFeatured
      ? { boxShadow: getThemeSpotlightShadow(resolvedAccent) }
      : {}),
    "--ol-kinetic-accent": resolvedAccent,
  } as React.CSSProperties;

  const handleToggleExpand = () => {
    const next = !isExpanded;
    if (!next) {
      const frame = iframeRef.current;
      if (frame) {
        try {
          frame.src = "about:blank";
        } catch {
          // Ignore iframe teardown errors
        }
      }
      setYtActive(false);
      setSpotifyActive(false);
    }
    setOverrideExpanded({ mode: displayMode, value: next });
    if (next) {
      onInteract?.();
    }
  };

  return (
    <div
      style={containerStyle}
      className={`relative w-full overflow-hidden transition-all duration-200 ${cardSurfaceClass}`}
    >
      {/* Header / Collapsible Bar */}
      <button
        type="button"
        onClick={handleToggleExpand}
        aria-expanded={isExpanded}
        className={`ol-kinetic-compact-card relative w-full flex items-center justify-between text-left cursor-pointer scroll-mt-16 focus-visible:outline-2 focus-visible:outline-offset-2 transition-colors ${
          compact && !isExpanded
            ? `min-h-12 ${isKinetic ? "pl-4 pr-3.5" : "px-3.5"} py-2`
            : `${isKinetic ? "pl-4 pr-4" : "px-4"} py-3`
        } ${isSurfaceLight ? "hover:bg-black/5" : "hover:bg-white/5"}`}
      >
        {isKinetic && (
          <span
            aria-hidden="true"
            className="ol-kinetic-compact-rail pointer-events-none absolute inset-y-0 left-0 w-1.5 -ml-0.5"
            style={{ backgroundColor: resolvedAccent }}
          />
        )}
        <div className="flex items-center gap-2.5 min-w-0 pr-2">
          <div
            style={pillStyle}
            className={`${
              compact && !isExpanded ? "w-7 h-7" : "w-8 h-8"
            } ${isKinetic ? "rounded-sm" : "rounded-full"} border flex items-center justify-center shrink-0`}
          >
            <ProviderIcon className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className={`${
                  compactPreview ? "text-xs" : "text-sm md:text-[15px]"
                } font-semibold leading-snug line-clamp-2`}
              >
                {resolvedTitle}
              </span>
              {isFeatured && (
                <span
                  style={pillStyle}
                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-sm border text-[9px] font-mono font-bold uppercase shrink-0"
                >
                  <Sparkles className="w-2.5 h-2.5" />
                  <span>Spotlight</span>
                </span>
              )}
            </div>
            {(!compact || isExpanded || Boolean(countdownLabel)) && (
              <div className="flex items-center gap-2 text-[10px] font-mono opacity-70">
                <span>{providerMeta.label} Embed</span>
                {countdownLabel && <span>• {countdownLabel}</span>}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {badge && (
            <span
              style={pillStyle}
              className="px-2 py-0.5 rounded-sm border text-[9px] font-mono font-bold uppercase"
            >
              {badge}
            </span>
          )}
          {isExpanded ? (
            <ChevronUp className="w-4 h-4 opacity-70" />
          ) : (
            <ChevronDown className="w-4 h-4 opacity-70" />
          )}
        </div>
      </button>

      {/* Expanded Rich Media Viewport */}
      {isExpanded && (
        <div className={`px-3 pb-3 pt-1 ${isSurfaceLight ? "border-t border-black/10" : "border-t border-white/10"}`}>
          {parsed.provider === "youtube" && (
            <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-black">
              {ytActive ? (
                <iframe
                  ref={iframeRef}
                  src={`${parsed.embedUrl}&autoplay=1`}
                  title={resolvedTitle}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  loading="lazy"
                  className="w-full h-full border-0"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setYtActive(true);
                    onInteract?.();
                  }}
                  className="relative w-full h-full group cursor-pointer block focus-visible:outline-2 focus-visible:outline-offset-2"
                  aria-label={`Play ${resolvedTitle}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={parsed.thumbnailUrl}
                    alt={resolvedTitle}
                    className="w-full h-full object-cover opacity-85 group-hover:opacity-100 transition-opacity"
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/20 transition-colors">
                    <div
                      style={{
                        borderColor: hexToRgba(resolvedAccent, 0.7) || "#fafafa",
                      }}
                      className="w-12 h-12 rounded-full bg-zinc-950/85 border-2 text-white flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform"
                    >
                      <Play className="w-5 h-5 fill-current ml-0.5" />
                    </div>
                  </div>
                </button>
              )}
            </div>
          )}

          {parsed.provider === "spotify" &&
            (compactPreview && !spotifyActive ? (
              <button
                type="button"
                onClick={() => {
                  setSpotifyActive(true);
                  onInteract?.();
                }}
                style={{
                  borderColor:
                    hexToRgba(resolvedAccent, 0.35) || "rgba(255,255,255,0.18)",
                }}
                className={`w-full rounded-xl border p-3.5 flex items-center justify-between gap-3 transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  isSurfaceLight
                    ? "bg-black/5 text-zinc-900 hover:bg-black/10"
                    : "bg-white/5 text-white hover:bg-white/10"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0 text-left">
                  <div
                    style={pillStyle}
                    className="w-9 h-9 rounded-lg border flex items-center justify-center shrink-0"
                  >
                    <Music className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{resolvedTitle}</p>
                    <p className="text-[10px] font-mono opacity-70">
                      Click to load Spotify preview
                    </p>
                  </div>
                </div>
                <span
                  style={pillStyle}
                  className="px-2.5 py-1 rounded-lg border text-[10px] font-bold inline-flex items-center gap-1 shrink-0"
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span>Load</span>
                </span>
              </button>
            ) : (
              <iframe
                ref={iframeRef}
                src={parsed.embedUrl}
                title={resolvedTitle}
                height={parsed.compact ? 152 : compactPreview ? 232 : 352}
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                loading="lazy"
                className="w-full rounded-xl border-0 bg-black/20"
              />
            ))}

          {parsed.provider === "github" && (
            <a
              href={parsed.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onInteract?.()}
              className={`block p-3.5 rounded-xl border transition-all ${
                isPageLight
                  ? "bg-zinc-50 border-black/10 hover:border-black/30 text-zinc-900"
                  : "bg-black/40 border-white/10 hover:border-white/25 text-white"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-mono font-bold truncate">
                    {repoInfo?.fullName || `${parsed.owner}/${parsed.repo}`}
                  </div>
                  <p className="text-[11px] opacity-75 line-clamp-2 mt-1 leading-relaxed">
                    {repoInfo?.description || "View source code, issues, and documentation on GitHub."}
                  </p>
                </div>
                <ExternalLink className="w-3.5 h-3.5 opacity-60 shrink-0 mt-0.5" />
              </div>
              <div className="flex items-center gap-3 mt-3 text-[11px] font-mono opacity-80">
                {repoInfo?.language && (
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-sky-400" />
                    <span>{repoInfo.language}</span>
                  </span>
                )}
                {repoInfo && (
                  <>
                    <span className="inline-flex items-center gap-1">
                      <Star className="w-3 h-3 text-amber-400" />
                      <span>{repoInfo.stars.toLocaleString()}</span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <GitFork className="w-3 h-3 opacity-70" />
                      <span>{repoInfo.forks.toLocaleString()}</span>
                    </span>
                  </>
                )}
                {!repoInfo && <span>github.com/{parsed.owner}/{parsed.repo}</span>}
              </div>
            </a>
          )}

          {parsed.provider === "generic" && (
            <a
              href={parsed.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onInteract?.()}
              style={{
                backgroundColor: btnColor,
                color: btnTextColor,
              }}
              className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium"
            >
              <span className="truncate">{parsed.url.replace(/^https?:\/\//, "")}</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0 ml-2" />
            </a>
          )}
        </div>
      )}
    </div>
  );
}
