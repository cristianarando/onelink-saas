"use client";

import React from "react";
import { LayoutGrid } from "lucide-react";
import type { ProfileLayoutMode, ProWidgetsConfig } from "@repo/shared";
import { ProWidgetsSection } from "./ProWidgetsSection";

export interface LayoutModeOption {
  id: ProfileLayoutMode;
  label: string;
  description: string;
  isPro: boolean;
}

export interface AppearanceLayoutTabProps {
  layoutMode: ProfileLayoutMode;
  enablePublicFilters: boolean;
  layoutOptions: readonly LayoutModeOption[];
  proWidgets: ProWidgetsConfig;
  accentColor: string;
  isProOrHigher: boolean;
  onChangeLayoutMode: (mode: ProfileLayoutMode) => void;
  onTogglePublicFilters: () => void;
  onChangeProWidgets: (next: ProWidgetsConfig) => void;
}

export function AppearanceLayoutTab({
  layoutMode,
  enablePublicFilters,
  layoutOptions,
  proWidgets,
  accentColor,
  isProOrHigher,
  onChangeLayoutMode,
  onTogglePublicFilters,
  onChangeProWidgets,
}: AppearanceLayoutTabProps) {
  return (
    <div className="space-y-6">
      <section
        id="section-layout"
        className="tactile-card rounded-2xl border border-white/10 bg-zinc-900/50 p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 pb-3.5">
          <div>
            <h2 className="text-sm font-semibold text-white flex items-center space-x-2">
              <LayoutGrid className="w-4 h-4 text-emerald-400" />
              <span>Desktop Layout &amp; Public Filters</span>
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Choose how your creator page adapts on desktop and enable live visitor filtering
            </p>
          </div>
          {!isProOrHigher && (
            <span className="px-2 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/30 text-amber-300 text-[10px] font-mono font-semibold">
              PRO+ Layouts
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {layoutOptions.map((opt) => {
            const active = layoutMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeLayoutMode(opt.id)}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  active
                    ? "bg-white text-zinc-950 border-white shadow-md"
                    : "bg-zinc-950/70 border-white/10 text-zinc-200 hover:border-zinc-500"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold">{opt.label}</span>
                  {opt.isPro && !isProOrHigher && (
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold ${
                        active
                          ? "bg-zinc-900 text-amber-300"
                          : "bg-amber-400/15 text-amber-300 border border-amber-400/30"
                      }`}
                    >
                      PRO
                    </span>
                  )}
                </div>
                <p
                  className={`text-[11px] mt-1 ${
                    active ? "text-zinc-700" : "text-zinc-400"
                  }`}
                >
                  {opt.description}
                </p>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onTogglePublicFilters}
          className={`w-full rounded-xl p-3 border text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
            enablePublicFilters
              ? "bg-zinc-800 border-white/50 text-white"
              : "bg-zinc-950/60 border-white/10 text-zinc-300 hover:border-zinc-500"
          }`}
        >
          <div>
            <p className="text-xs font-semibold flex items-center gap-1.5">
              <span>Visitor Search, Category &amp; HUB Filters</span>
              {!isProOrHigher && (
                <span className="px-1.5 py-0.5 rounded bg-amber-400/15 border border-amber-400/30 text-amber-300 text-[8px] font-mono">
                  PRO
                </span>
              )}
            </p>
            <p className="text-[10px] text-zinc-400 mt-0.5">
              Display a live search bar, topic pills, and HUB format toggle above your public links
            </p>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
              enablePublicFilters
                ? "bg-emerald-500 text-zinc-950"
                : "bg-zinc-800 text-zinc-400"
            }`}
          >
            {enablePublicFilters ? "ON" : "OFF"}
          </span>
        </button>
      </section>

      <ProWidgetsSection
        value={proWidgets}
        isProOrHigher={isProOrHigher}
        accentColor={accentColor}
        onChange={onChangeProWidgets}
      />
    </div>
  );
}
