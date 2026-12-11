"use client";

import React, { useEffect, useId, useState } from "react";
import {
  Activity,
  ExternalLink,
  FolderGit2,
  GitFork,
  Link2,
  MousePointerClick,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import {
  GITHUB_WIDGET_TARGET_REGEX,
  type ProWidgetsConfig,
  type PublicProfileMetrics,
} from "@repo/shared";
import { hexToRgba } from "@/lib/theme-engine";
import type { WebGitHubWidgetStats } from "@/app/api/widgets/github/route";

export interface MetricPresenceTileProps {
  metricTile: ProWidgetsConfig["metricTile"];
  metrics?: PublicProfileMetrics | null;
  accentColor: string;
  isPageLight?: boolean;
  skipRemoteFetch?: boolean;
  compact?: boolean;
}

const GH_CLIENT_CACHE_TTL_MS = 5 * 60 * 1000;

export function willMetricTileRender(
  metricTile?: ProWidgetsConfig["metricTile"] | null,
  metrics?: PublicProfileMetrics | null
): boolean {
  if (!metricTile?.enabled) return false;
  const hasPresence = Boolean(metricTile.showPresence);
  const hasStats = Boolean(metricTile.showLiveStats && metrics);
  const hasCustom = Boolean(
    metricTile.customLabel?.trim() && metricTile.customValue?.trim()
  );
  const hasGitHub = Boolean(
    metricTile.githubTarget &&
      GITHUB_WIDGET_TARGET_REGEX.test(metricTile.githubTarget.trim())
  );
  return hasPresence || hasStats || hasCustom || hasGitHub;
}

function buildSparklinePaths(series: number[]): {
  linePath: string;
  areaPath: string;
} {
  const safe = series.length >= 2 ? series : [0, 0, 0, 0, 0, 0, 0];
  const maxVal = Math.max(...safe, 1);
  const width = 112;
  const height = 28;
  const padY = 3;

  const points = safe.map((val, idx) => {
    const x =
      safe.length <= 1 ? 0 : (idx / (safe.length - 1)) * width;
    const ratio = Math.max(0, Math.min(1, val / maxVal));
    const y = height - padY - ratio * (height - padY * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const linePath = `M ${points.join(" L ")}`;
  const areaPath = `${linePath} L ${width},${height} L 0,${height} Z`;
  return { linePath, areaPath };
}

export function MetricPresenceTile({
  metricTile,
  metrics,
  accentColor,
  isPageLight = false,
  skipRemoteFetch = false,
  compact = false,
}: MetricPresenceTileProps) {
  const gradId = useId();
  const normalizedTarget = metricTile.githubTarget?.trim() || "";
  const isValidGhTarget =
    Boolean(normalizedTarget) &&
    GITHUB_WIDGET_TARGET_REGEX.test(normalizedTarget);

  const [ghState, setGhState] = useState<{
    target: string;
    stats: WebGitHubWidgetStats | null;
  }>({ target: "", stats: null });

  useEffect(() => {
    if (!metricTile.enabled || !isValidGhTarget || skipRemoteFetch) {
      return;
    }

    let active = true;
    const cacheKey = `onelink_gh_widget_${normalizedTarget.toLowerCase()}`;

    const loadGitHubStats = async () => {
      await Promise.resolve();
      if (!active) return;

      try {
        const cachedRaw = sessionStorage.getItem(cacheKey);
        if (cachedRaw) {
          const parsed = JSON.parse(cachedRaw) as {
            expiresAt: number;
            stats: WebGitHubWidgetStats;
          };
          if (parsed.expiresAt > Date.now() && parsed.stats) {
            setGhState({ target: normalizedTarget, stats: parsed.stats });
            return;
          }
        }
      } catch {
        // Ignore sessionStorage read errors
      }

      try {
        const res = await fetch(
          `/api/widgets/github?target=${encodeURIComponent(normalizedTarget)}`
        );
        if (!res.ok || !active) return;
        const data = (await res.json()) as WebGitHubWidgetStats;
        if (!active) return;
        setGhState({ target: normalizedTarget, stats: data });
        try {
          sessionStorage.setItem(
            cacheKey,
            JSON.stringify({
              expiresAt: Date.now() + GH_CLIENT_CACHE_TTL_MS,
              stats: data,
            })
          );
        } catch {
          // Ignore sessionStorage quota errors
        }
      } catch {
        // Silent failure: GitHub chip remains hidden cleanly
      }
    };

    void loadGitHubStats();
    return () => {
      active = false;
    };
  }, [metricTile.enabled, isValidGhTarget, normalizedTarget, skipRemoteFetch]);

  if (!willMetricTileRender(metricTile, metrics)) {
    return null;
  }

  const accent = accentColor?.trim() || "#10b981";
  const surfaceBg = isPageLight
    ? "rgba(255, 255, 255, 0.78)"
    : "rgba(9, 9, 11, 0.62)";
  const surfaceBorder = isPageLight
    ? "rgba(15, 23, 42, 0.14)"
    : "rgba(255, 255, 255, 0.14)";
  const accentGlow = hexToRgba(accent, 0.14) || "rgba(16, 185, 129, 0.14)";

  const activeGhStats =
    ghState.target === normalizedTarget ? ghState.stats : null;
  const hasCustomKpi = Boolean(
    metricTile.customLabel?.trim() && metricTile.customValue?.trim()
  );
  const sparkline = metrics
    ? buildSparklinePaths(metrics.dailySeries7d)
    : null;

  return (
    <section
      aria-label="Live metrics and presence"
      style={{
        backgroundColor: surfaceBg,
        borderColor: surfaceBorder,
        backgroundImage: `radial-gradient(circle at 88% 12%, ${accentGlow}, transparent 58%)`,
      }}
      className={`rounded-2xl border backdrop-blur-md shadow-sm space-y-2.5 ${
        compact ? "p-3" : "p-4"
      }`}
    >
      {/* Top Row: Presence & Custom KPI */}
      {(metricTile.showPresence || hasCustomKpi) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {metricTile.showPresence && (
            <span
              className={`inline-flex items-center gap-2 text-xs font-medium ${
                isPageLight ? "text-zinc-800" : "text-zinc-100"
              }`}
            >
              <span className="relative flex h-2.5 w-2.5">
                <span
                  style={{ backgroundColor: accent }}
                  className="absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping motion-reduce:animate-none"
                />
                <span
                  style={{ backgroundColor: accent }}
                  className="relative inline-flex rounded-full h-2.5 w-2.5"
                />
              </span>
              <span>
                {metricTile.presenceText?.trim() || "Available for projects"}
              </span>
            </span>
          )}

          {hasCustomKpi && (
            <div
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs ${
                isPageLight
                  ? "bg-black/[0.04] border-black/10 text-zinc-900"
                  : "bg-white/[0.05] border-white/10 text-white"
              }`}
            >
              <Sparkles className="w-3 h-3 shrink-0" style={{ color: accent }} />
              <span
                className={isPageLight ? "text-zinc-600" : "text-zinc-400"}
              >
                {metricTile.customLabel?.trim()}:
              </span>
              <span className="font-bold tabular-nums">
                {metricTile.customValue?.trim()}
              </span>
              {metricTile.customDelta?.trim() && (
                <span
                  style={{
                    color: accent,
                    backgroundColor:
                      hexToRgba(accent, 0.14) || "rgba(16,185,129,0.14)",
                  }}
                  className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold"
                >
                  {metricTile.customDelta.trim()}
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Live Stats + 7d Sparkline */}
      {metricTile.showLiveStats && metrics && (
        <div className="flex items-center justify-between gap-3 pt-0.5">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="inline-flex items-center gap-1.5">
              <MousePointerClick
                className="w-3.5 h-3.5"
                style={{ color: accent }}
              />
              <span
                className={`font-bold tabular-nums ${
                  isPageLight ? "text-zinc-950" : "text-white"
                }`}
              >
                {metrics.totalClicks.toLocaleString()}
              </span>
              <span
                className={isPageLight ? "text-zinc-500" : "text-zinc-400"}
              >
                clicks
              </span>
            </div>

            <div className="inline-flex items-center gap-1">
              <Link2
                className={`w-3.5 h-3.5 ${
                  isPageLight ? "text-zinc-500" : "text-zinc-400"
                }`}
              />
              <span
                className={`font-semibold tabular-nums ${
                  isPageLight ? "text-zinc-900" : "text-zinc-100"
                }`}
              >
                {metrics.activeLinksCount}
              </span>
              <span
                className={isPageLight ? "text-zinc-500" : "text-zinc-400"}
              >
                links
              </span>
            </div>

            {metrics.hubCount > 0 && (
              <div className="inline-flex items-center gap-1">
                <Activity
                  className={`w-3.5 h-3.5 ${
                    isPageLight ? "text-zinc-500" : "text-zinc-400"
                  }`}
                />
                <span
                  className={`font-semibold tabular-nums ${
                    isPageLight ? "text-zinc-900" : "text-zinc-100"
                  }`}
                >
                  {metrics.hubCount}
                </span>
                <span
                  className={isPageLight ? "text-zinc-500" : "text-zinc-400"}
                >
                  hubs
                </span>
              </div>
            )}
          </div>

          {sparkline && (
            <svg
              width="112"
              height="28"
              viewBox="0 0 112 28"
              aria-hidden="true"
              className="shrink-0 overflow-visible"
            >
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={accent} stopOpacity="0.35" />
                  <stop offset="100%" stopColor={accent} stopOpacity="0.02" />
                </linearGradient>
              </defs>
              <path d={sparkline.areaPath} fill={`url(#${gradId})`} />
              <path
                d={sparkline.linePath}
                fill="none"
                stroke={accent}
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </div>
      )}

      {/* Cached GitHub Stats Row */}
      {isValidGhTarget && activeGhStats?.available && (
        <a
          href={
            activeGhStats.url ||
            `https://github.com/${encodeURI(normalizedTarget)}`
          }
          target="_blank"
          rel="noopener noreferrer"
          className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border text-xs transition ${
            isPageLight
              ? "bg-black/[0.03] border-black/10 text-zinc-800 hover:bg-black/[0.06]"
              : "bg-white/[0.04] border-white/10 text-zinc-200 hover:bg-white/[0.08]"
          }`}
        >
          <span className="inline-flex items-center gap-1.5 font-mono truncate">
            <FolderGit2 className="w-3.5 h-3.5 shrink-0" style={{ color: accent }} />
            <span className="truncate">{activeGhStats.fullName || normalizedTarget}</span>
          </span>

          <span className="inline-flex items-center gap-2.5 shrink-0 font-mono text-[11px] tabular-nums">
            {activeGhStats.kind === "repo" ? (
              <>
                <span className="inline-flex items-center gap-1">
                  <Star className="w-3 h-3 text-amber-400" />
                  {(activeGhStats.stars ?? 0).toLocaleString()}
                </span>
                <span className="inline-flex items-center gap-1 opacity-75">
                  <GitFork className="w-3 h-3" />
                  {(activeGhStats.forks ?? 0).toLocaleString()}
                </span>
              </>
            ) : (
              <>
                <span className="inline-flex items-center gap-1">
                  <FolderGit2 className="w-3 h-3 opacity-80" />
                  {(activeGhStats.repos ?? 0).toLocaleString()}
                </span>
                <span className="inline-flex items-center gap-1 opacity-75">
                  <Users className="w-3 h-3" />
                  {(activeGhStats.followers ?? 0).toLocaleString()}
                </span>
              </>
            )}
            <ExternalLink className="w-3 h-3 opacity-60" />
          </span>
        </a>
      )}
    </section>
  );
}
