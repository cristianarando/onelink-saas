"use client";

import React, { useMemo, useState } from "react";
import { Search, X, Layers, ExternalLink, FolderKanban } from "lucide-react";
import type { HubConfig, TeaserTint } from "@repo/shared";
import { LinkPill } from "./LinkPill";

export interface PublicProfileLinkItem {
  id: string;
  title: string;
  url: string | null;
  content?: string | null;
  type: "LINK" | "HEADER" | "DIVIDER" | "DONATION" | "NOTE" | "EMBED" | "HUB";
  position: number;
  thumbnailUrl: string | null;
  badge?: string | null;
  isFeatured?: boolean;
  expiresAt?: string | null;
  isPasswordProtected?: boolean;
  isAgeRestricted?: boolean;
  category?: string | null;
  tags?: string[];
  colSpan?: number | null;
  hubSlug?: string | null;
  hubConfig?: HubConfig | null;
  hasSmartRouting?: boolean;
}

export interface BentoProfileGridProps {
  profileId: string;
  username: string;
  links: PublicProfileLinkItem[];
  layoutMode: string;
  enablePublicFilters: boolean;
  btnStyle: string;
  btnColor: string;
  btnTextColor: string;
  btnRadius: number;
  cardStyle: string;
  accentColor: string;
  scrollAutoActivate: boolean;
  bgValue: string;
  textColor: string;
  isPageLight: boolean;
  teaserEnabledEverywhere?: boolean;
  teaserTint?: TeaserTint;
}

export function BentoProfileGrid({
  profileId,
  username,
  links,
  layoutMode,
  enablePublicFilters,
  btnStyle,
  btnColor,
  btnTextColor,
  btnRadius,
  cardStyle,
  accentColor,
  scrollAutoActivate,
  bgValue,
  textColor,
  isPageLight,
  teaserEnabledEverywhere = false,
  teaserTint = "accent",
}: BentoProfileGridProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [formatFilter, setFormatFilter] = useState<"ALL" | "DIRECT" | "HUB">("ALL");

  const sortedLinks = useMemo(
    () => [...links].sort((a, b) => a.position - b.position),
    [links]
  );

  const categories = useMemo(() => {
    const unique = new Set<string>();
    for (const item of sortedLinks) {
      const cat = item.category?.trim();
      if (cat) unique.add(cat);
    }
    return Array.from(unique);
  }, [sortedLinks]);

  const hasHubs = useMemo(
    () => sortedLinks.some((item) => item.type === "HUB"),
    [sortedLinks]
  );

  const isFiltered =
    enablePublicFilters &&
    (searchQuery.trim().length > 0 ||
      selectedCategory !== "ALL" ||
      formatFilter !== "ALL");

  const visibleLinks = useMemo(() => {
    if (!enablePublicFilters) return sortedLinks;
    const q = searchQuery.trim().toLowerCase();

    return sortedLinks.filter((item) => {
      if (item.type === "HEADER" || item.type === "DIVIDER") {
        return !isFiltered;
      }

      if (selectedCategory !== "ALL") {
        if ((item.category?.trim() || "") !== selectedCategory) return false;
      }

      if (formatFilter === "HUB" && item.type !== "HUB") return false;
      if (formatFilter === "DIRECT" && item.type === "HUB") return false;

      if (q) {
        const haystack = [
          item.title,
          item.badge || "",
          item.category || "",
          item.hubSlug || "",
          ...(Array.isArray(item.tags) ? item.tags : []),
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [
    enablePublicFilters,
    sortedLinks,
    searchQuery,
    selectedCategory,
    formatFilter,
    isFiltered,
  ]);

  const normalizedLayout = (layoutMode || "CLASSIC").toUpperCase();
  const isBento = normalizedLayout === "BENTO";
  const isGrouped = normalizedLayout === "GROUPED";
  const isList = normalizedLayout === "LIST";

  const groupedSections = useMemo(() => {
    if (!isGrouped) return [];
    const map = new Map<string, PublicProfileLinkItem[]>();
    for (const item of visibleLinks) {
      if (item.type === "HEADER" || item.type === "DIVIDER") continue;
      const bucket = item.category?.trim() || "Highlights & Links";
      const current = map.get(bucket);
      if (current) {
        current.push(item);
      } else {
        map.set(bucket, [item]);
      }
    }
    return Array.from(map.entries());
  }, [isGrouped, visibleLinks]);

  const renderCard = (link: PublicProfileLinkItem, idx: number, bentoCard: boolean) => {
    const isFullRow =
      link.type === "HEADER" || link.type === "DIVIDER" || link.type === "EMBED";
    const spanClass = bentoCard
      ? isFullRow
        ? "col-span-full"
        : link.colSpan === 2
          ? "md:col-span-2"
          : ""
      : "";

    return (
      <div key={link.id} className={spanClass}>
        <LinkPill
          id={link.id}
          title={link.title}
          url={link.url}
          content={link.content}
          type={link.type}
          thumbnailUrl={link.thumbnailUrl}
          profileId={profileId}
          username={username}
          badge={link.badge}
          isFeatured={link.isFeatured}
          expiresAt={link.expiresAt}
          btnStyle={btnStyle}
          btnColor={btnColor}
          btnTextColor={btnTextColor}
          btnRadius={btnRadius}
          cardStyle={cardStyle}
          accentColor={accentColor}
          scrollAutoActivate={scrollAutoActivate}
          cardIndex={idx}
          isPasswordProtected={link.isPasswordProtected}
          isAgeRestricted={link.isAgeRestricted}
          category={link.category}
          tags={link.tags}
          colSpan={link.colSpan}
          hubSlug={link.hubSlug}
          hubConfig={link.hubConfig}
          hasSmartRouting={link.hasSmartRouting}
          bentoCard={bentoCard && !isFullRow && link.type !== "DONATION" && link.type !== "NOTE"}
          compactList={isList}
          teaserEnabledEverywhere={teaserEnabledEverywhere}
          teaserTint={teaserTint}
          pageBgColor={bgValue}
          pageTextColor={textColor}
        />
      </div>
    );
  };

  return (
    <section aria-label="Creator Links" className="w-full mb-8 space-y-4">
      {enablePublicFilters && sortedLinks.length > 0 && (
        <div
          className={`p-3 rounded-2xl border backdrop-blur-md space-y-2.5 ${
            isPageLight
              ? "bg-white/70 border-black/10 text-zinc-900"
              : "bg-black/35 border-white/10 text-white"
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="relative flex-1">
              <Search
                className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 ${
                  isPageLight ? "text-zinc-500" : "text-zinc-400"
                }`}
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search links, categories, or #tags..."
                aria-label="Search links"
                className={`w-full pl-8 pr-8 py-1.5 rounded-xl text-xs border transition-colors focus:outline-none ${
                  isPageLight
                    ? "bg-white border-black/10 text-zinc-900 placeholder:text-zinc-500 focus:border-zinc-500"
                    : "bg-zinc-900/70 border-white/10 text-white placeholder:text-zinc-500 focus:border-white/30"
                }`}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {hasHubs && (
              <div
                className={`inline-flex items-center p-0.5 rounded-xl border shrink-0 ${
                  isPageLight
                    ? "bg-black/5 border-black/10"
                    : "bg-white/5 border-white/10"
                }`}
              >
                {(
                  [
                    { id: "ALL", label: "All", icon: null },
                    { id: "DIRECT", label: "Direct", icon: ExternalLink },
                    { id: "HUB", label: "HUB", icon: Layers },
                  ] as const
                ).map((tab) => {
                  const active = formatFilter === tab.id;
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setFormatFilter(tab.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${
                        active
                          ? isPageLight
                            ? "bg-zinc-900 text-white shadow-xs"
                            : "bg-white text-zinc-950 shadow-xs"
                          : isPageLight
                            ? "text-zinc-700 hover:text-zinc-950"
                            : "text-zinc-400 hover:text-white"
                      }`}
                    >
                      {Icon && <Icon className="w-3 h-3" />}
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {categories.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 custom-scrollbar">
              <button
                type="button"
                onClick={() => setSelectedCategory("ALL")}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap transition-all cursor-pointer ${
                  selectedCategory === "ALL"
                    ? isPageLight
                      ? "bg-zinc-900 text-white"
                      : "bg-white text-zinc-950"
                    : isPageLight
                      ? "bg-black/8 text-zinc-700 hover:bg-black/12"
                      : "bg-white/10 text-zinc-300 hover:bg-white/15"
                }`}
              >
                All Topics
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === cat
                      ? isPageLight
                        ? "bg-zinc-900 text-white"
                        : "bg-white text-zinc-950"
                      : isPageLight
                        ? "bg-black/8 text-zinc-700 hover:bg-black/12"
                        : "bg-white/10 text-zinc-300 hover:bg-white/15"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {visibleLinks.length === 0 ? (
        <div
          className={`text-center py-10 px-4 rounded-2xl border border-dashed text-sm ${
            isPageLight
              ? "border-black/15 text-zinc-600"
              : "border-white/10 text-zinc-400"
          }`}
        >
          {isFiltered ? (
            <div className="space-y-2">
              <p>No links match your active search or filters.</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory("ALL");
                  setFormatFilter("ALL");
                }}
                className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                  isPageLight
                    ? "bg-zinc-900 text-white"
                    : "bg-white text-zinc-950"
                }`}
              >
                Reset filters
              </button>
            </div>
          ) : (
            "No links published yet."
          )}
        </div>
      ) : isBento ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 grid-flow-row-dense gap-3.5">
          {visibleLinks.map((link, idx) => renderCard(link, idx, true))}
        </div>
      ) : isGrouped ? (
        <div className="space-y-6">
          {groupedSections.map(([sectionName, sectionItems]) => (
            <div key={sectionName} className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <h2
                  className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider font-semibold opacity-80"
                  style={{ color: textColor }}
                >
                  <FolderKanban className="w-3.5 h-3.5" />
                  <span>{sectionName}</span>
                </h2>
                <span className="text-[11px] font-mono opacity-55">
                  {sectionItems.length}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {sectionItems.map((link, idx) => renderCard(link, idx, false))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className={`flex flex-col ${isList ? "gap-1.5" : "gap-3.5"}`}>
          {visibleLinks.map((link, idx) => renderCard(link, idx, false))}
        </div>
      )}
    </section>
  );
}
