"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Activity, Clock, Lock } from "lucide-react";
import type { AnalyticsData } from "@/lib/api-client";

export interface ActivityHeatmap90dProps {
  heatmap90d?: AnalyticsData["heatmap90d"];
  hourlyDistribution?: AnalyticsData["hourlyDistribution"];
  heatmapUnlocked?: boolean;
}

function getHeatmapCellClass(total: number, maxTotal: number): string {
  if (total <= 0 || maxTotal <= 0) {
    return "bg-zinc-900 border-white/5";
  }
  const ratio = total / maxTotal;
  if (ratio >= 0.75) return "bg-emerald-400 border-emerald-300/60";
  if (ratio >= 0.5) return "bg-emerald-500/80 border-emerald-400/50";
  if (ratio >= 0.25) return "bg-emerald-600/60 border-emerald-500/40";
  return "bg-emerald-800/60 border-emerald-700/40";
}

export function ActivityHeatmap90d({
  heatmap90d = [],
  hourlyDistribution = [],
  heatmapUnlocked = false,
}: ActivityHeatmap90dProps) {
  const [hoveredDay, setHoveredDay] = useState<{
    date: string;
    views: number;
    clicks: number;
    total: number;
  } | null>(null);
  const [hoveredHour, setHoveredHour] = useState<{
    hour: number;
    views: number;
    clicks: number;
    total: number;
  } | null>(null);

  const maxDayTotal = useMemo(
    () => Math.max(0, ...heatmap90d.map((d) => d.total)),
    [heatmap90d]
  );

  const totalEvents90d = useMemo(
    () => heatmap90d.reduce((acc, d) => acc + d.total, 0),
    [heatmap90d]
  );

  const normalizedHours = useMemo(() => {
    const map = new Map(hourlyDistribution.map((h) => [h.hour, h]));
    return Array.from({ length: 24 }, (_, hour) => {
      const found = map.get(hour);
      return (
        found || {
          hour,
          views: 0,
          clicks: 0,
          total: 0,
        }
      );
    });
  }, [hourlyDistribution]);

  const peakHour = useMemo(() => {
    let best = normalizedHours[0];
    for (const entry of normalizedHours) {
      if (entry.total > best.total) best = entry;
    }
    return best;
  }, [normalizedHours]);

  const maxHourTotal = useMemo(
    () => Math.max(1, ...normalizedHours.map((h) => h.total)),
    [normalizedHours]
  );

  const paddedDays = useMemo(() => {
    if (heatmap90d.length === 0) return [];
    const firstDate = new Date(`${heatmap90d[0].date}T00:00:00Z`);
    const leadingBlanks = Number.isNaN(firstDate.getTime())
      ? 0
      : firstDate.getUTCDay();
    return [
      ...Array.from({ length: leadingBlanks }, () => null),
      ...heatmap90d,
    ];
  }, [heatmap90d]);

  return (
    <section
      aria-label="90-Day Activity Heatmap and Peak Hours"
      className="relative bg-[#121215] rounded-xl border border-white/5 p-5 sm:p-6 space-y-6 overflow-hidden"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-white/5">
        <div>
          <h2 className="text-base font-semibold text-white flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-400" />
            <span>90-Day Engagement Heatmap &amp; 24h UTC Peaks</span>
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Daily contribution cadence and hourly global audience activity ({totalEvents90d.toLocaleString()} events tracked)
          </p>
        </div>

        <div className="flex items-center gap-2 text-[11px] font-mono text-zinc-400">
          {hoveredDay ? (
            <span className="px-2.5 py-1 rounded-full bg-zinc-900 border border-white/10 text-zinc-200">
              {hoveredDay.date}: {hoveredDay.views} views · {hoveredDay.clicks} clicks
            </span>
          ) : (
            <span className="px-2.5 py-1 rounded-full bg-zinc-900 border border-white/10">
              Last 90 UTC Days
            </span>
          )}
        </div>
      </div>

      {/* Heatmap Matrix */}
      <div className={!heatmapUnlocked ? "blur-[3px] opacity-40 pointer-events-none select-none space-y-6" : "space-y-6"}>
        <div className="overflow-x-auto pb-1 custom-scrollbar">
          <div className="inline-grid grid-rows-7 grid-flow-col gap-1.5 min-w-full sm:min-w-0">
            {paddedDays.length === 0
              ? Array.from({ length: 91 }, (_, i) => (
                  <div
                    key={i}
                    className="w-3.5 h-3.5 rounded-[3px] border bg-zinc-900 border-white/5"
                  />
                ))
              : paddedDays.map((day, idx) =>
                  day ? (
                    <div
                      key={day.date}
                      onMouseEnter={() => setHoveredDay(day)}
                      onMouseLeave={() => setHoveredDay(null)}
                      title={`${day.date}: ${day.views} views, ${day.clicks} clicks`}
                      className={`w-3.5 h-3.5 rounded-[3px] border transition-transform hover:scale-125 ${getHeatmapCellClass(
                        day.total,
                        maxDayTotal
                      )}`}
                    />
                  ) : (
                    <div key={`pad-${idx}`} className="w-3.5 h-3.5" aria-hidden="true" />
                  )
                )}
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-zinc-500 font-mono">
          <span>Contribution Intensity</span>
          <div className="flex items-center gap-1.5">
            <span>Less</span>
            <span className="w-3 h-3 rounded-[2px] bg-zinc-900 border border-white/5" />
            <span className="w-3 h-3 rounded-[2px] bg-emerald-800/60 border border-emerald-700/40" />
            <span className="w-3 h-3 rounded-[2px] bg-emerald-600/60 border border-emerald-500/40" />
            <span className="w-3 h-3 rounded-[2px] bg-emerald-500/80 border border-emerald-400/50" />
            <span className="w-3 h-3 rounded-[2px] bg-emerald-400 border border-emerald-300/60" />
            <span>More</span>
          </div>
        </div>

        {/* 24-Hour UTC Distribution */}
        <div className="pt-4 border-t border-white/5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
              <Clock className="w-3.5 h-3.5 text-emerald-400" />
              <span>24-Hour Peak Windows (UTC)</span>
            </span>
            <span className="text-[11px] font-mono text-zinc-400">
              {hoveredHour
                ? `${String(hoveredHour.hour).padStart(2, "0")}:00 UTC — ${hoveredHour.views} views · ${hoveredHour.clicks} clicks`
                : `Peak window: ${String(peakHour.hour).padStart(2, "0")}:00 UTC (${peakHour.total} events)`}
            </span>
          </div>

          <div className="grid grid-cols-24 gap-1 items-end h-24 pt-2">
            {normalizedHours.map((entry) => {
              const pct =
                entry.total > 0
                  ? Math.max(12, Math.round((entry.total / maxHourTotal) * 100))
                  : 6;
              const isPeak = peakHour.total > 0 && entry.hour === peakHour.hour;
              return (
                <div
                  key={entry.hour}
                  onMouseEnter={() => setHoveredHour(entry)}
                  onMouseLeave={() => setHoveredHour(null)}
                  title={`${String(entry.hour).padStart(2, "0")}:00 UTC — ${entry.total} events`}
                  className="h-full flex flex-col justify-end items-center group cursor-pointer"
                >
                  <div
                    style={{ height: `${pct}%` }}
                    className={`w-full rounded-t-xs transition-all ${
                      entry.total === 0
                        ? "bg-zinc-800/70"
                        : isPeak
                          ? "bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.45)]"
                          : "bg-emerald-500/55 group-hover:bg-emerald-400"
                    }`}
                  />
                </div>
              );
            })}
          </div>

          <div className="flex justify-between text-[10px] font-mono text-zinc-500">
            <span>00:00 UTC</span>
            <span>06:00</span>
            <span>12:00</span>
            <span>18:00</span>
            <span>23:00 UTC</span>
          </div>
        </div>
      </div>

      {/* Pro Upgrade Overlay for Free Tier */}
      {!heatmapUnlocked && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center p-6 text-center bg-black/45 backdrop-blur-[2px]">
          <div className="max-w-sm space-y-3 p-5 rounded-2xl bg-[#0e0e11]/95 border border-white/15 shadow-2xl">
            <div className="w-10 h-10 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-400 flex items-center justify-center mx-auto">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">
                Unlock 90-Day Heatmap &amp; Peak Hours
              </h3>
              <p className="text-xs text-zinc-400 mt-1">
                See long-term visitor trends and exact UTC peak hours with{" "}
                <strong>Creator Pro ($2/mo)</strong> or{" "}
                <strong>Enterprise ($5/mo)</strong>.
              </p>
            </div>
            <Link
              href="/studio/billing"
              className="inline-flex items-center justify-center px-4 py-2 rounded-full bg-white text-zinc-950 text-xs font-semibold hover:bg-zinc-200 transition-colors"
            >
              Upgrade for $2/mo →
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
