"use client";

import React from "react";
import Link from "next/link";
import {
  Code2,
  Image as ImageIcon,
  Layers,
  Lock,
  Plus,
  Trash2,
  Video,
} from "lucide-react";
import type { HeroArtworkId, HubConfig, HubGalleryItem, HubSubLink } from "@repo/shared";
import { HERO_ARTWORK_OPTIONS } from "@/lib/hero-artworks";

export interface HubConfigEditorProps {
  hubSlug: string;
  onChangeHubSlug: (slug: string) => void;
  config: HubConfig;
  onChangeConfig: (next: HubConfig) => void;
  isEnterpriseTier: boolean;
  suggestedTitle?: string;
}

function slugifyTitle(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

export function HubConfigEditor({
  hubSlug,
  onChangeHubSlug,
  config,
  onChangeConfig,
  isEnterpriseTier,
  suggestedTitle = "",
}: HubConfigEditorProps) {
  const subLinks = Array.isArray(config.subLinks) ? config.subLinks : [];
  const gallery = Array.isArray(config.gallery) ? config.gallery : [];

  const updateField = <K extends keyof HubConfig>(key: K, value: HubConfig[K]) => {
    onChangeConfig({ ...config, [key]: value });
  };

  const handleAddSubLink = () => {
    if (subLinks.length >= 12) return;
    const nextItem: HubSubLink = {
      id: `sub_${Date.now()}_${subLinks.length}`,
      label: "",
      sublabel: "",
      url: "https://",
      variant: subLinks.length === 0 ? "primary" : "secondary",
    };
    updateField("subLinks", [...subLinks, nextItem]);
  };

  const handleUpdateSubLink = (id: string, patch: Partial<HubSubLink>) => {
    updateField(
      "subLinks",
      subLinks.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const handleRemoveSubLink = (id: string) => {
    updateField(
      "subLinks",
      subLinks.filter((item) => item.id !== id)
    );
  };

  const handleAddGalleryItem = () => {
    if (gallery.length >= 8) return;
    const nextItem: HubGalleryItem = {
      id: `img_${Date.now()}_${gallery.length}`,
      imageUrl: "",
      caption: "",
    };
    updateField("gallery", [...gallery, nextItem]);
  };

  const handleUpdateGalleryItem = (id: string, patch: Partial<HubGalleryItem>) => {
    updateField(
      "gallery",
      gallery.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const handleRemoveGalleryItem = (id: string) => {
    updateField(
      "gallery",
      gallery.filter((item) => item.id !== id)
    );
  };

  return (
    <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-3.5 mb-2">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-emerald-300 flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-emerald-400" />
          <span>Rich HUB Micro-Landing Builder</span>
        </span>
        {!isEnterpriseTier ? (
          <Link
            href="/studio/billing"
            className="px-2 py-0.5 rounded-full bg-purple-500/15 border border-purple-400/30 text-[10px] font-mono text-purple-200 hover:bg-purple-500/25 flex items-center gap-1"
          >
            <Lock className="w-2.5 h-2.5" />
            <span>Enterprise ($5/mo)</span>
          </Link>
        ) : (
          <span className="px-2 py-0.5 rounded-full bg-emerald-400/20 text-emerald-200 text-[10px] font-mono font-bold">
            Dedicated /h/slug Page
          </span>
        )}
      </div>

      {!isEnterpriseTier && (
        <div className="p-2.5 rounded-lg bg-zinc-900/90 border border-white/10 text-[11px] text-zinc-300 flex items-center justify-between gap-2">
          <span>
            Publishing HUB Micro-Landings requires <strong>Enterprise Studio ($5/mo)</strong>.
          </span>
          <Link
            href="/studio/billing"
            className="text-emerald-400 font-semibold hover:underline shrink-0"
          >
            Upgrade →
          </Link>
        </div>
      )}

      {/* Hub Slug & Eyebrow */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-[11px] font-mono uppercase text-zinc-300">
              HUB Path Slug
            </label>
            {suggestedTitle.trim() && (
              <button
                type="button"
                onClick={() => onChangeHubSlug(slugifyTitle(suggestedTitle))}
                className="text-[10px] font-mono text-emerald-300 hover:underline cursor-pointer"
              >
                From title
              </button>
            )}
          </div>
          <div className="flex items-center rounded-lg bg-zinc-950 border border-white/10 px-2.5 py-1.5 text-xs font-mono">
            <span className="text-zinc-500 mr-1">/h/</span>
            <input
              type="text"
              value={hubSlug}
              onChange={(e) =>
                onChangeHubSlug(
                  e.target.value
                    .toLowerCase()
                    .replace(/[^a-z0-9-]/g, "-")
                    .replace(/-{2,}/g, "-")
                )
              }
              placeholder="my-launch-kit"
              maxLength={64}
              className="w-full bg-transparent text-white placeholder-zinc-600 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-mono uppercase text-zinc-300 mb-1">
            Eyebrow Tag (Optional)
          </label>
          <input
            type="text"
            value={config.eyebrow || ""}
            onChange={(e) => updateField("eyebrow", e.target.value || null)}
            placeholder="e.g. CASE STUDY · OPEN SOURCE"
            maxLength={60}
            className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-white/10 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-400"
          />
        </div>
      </div>

      {/* Summary */}
      <div>
        <label className="block text-[11px] font-mono uppercase text-zinc-300 mb-1">
          Rich Description / Summary
        </label>
        <textarea
          rows={3}
          maxLength={1200}
          value={config.summary || ""}
          onChange={(e) => updateField("summary", e.target.value || null)}
          placeholder="Explain what visitors will find in this micro-landing page..."
          className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-white/10 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-400 leading-relaxed"
        />
      </div>

      {/* Cover Image & Artwork */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label className="block text-[11px] font-mono uppercase text-zinc-300 mb-1">
            Cover Image URL (HTTPS)
          </label>
          <input
            type="url"
            value={config.coverImageUrl || ""}
            onChange={(e) => updateField("coverImageUrl", e.target.value || null)}
            placeholder="https://images.unsplash.com/..."
            className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-white/10 text-xs font-mono text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-400"
          />
        </div>

        <div>
          <label className="block text-[11px] font-mono uppercase text-zinc-300 mb-1">
            Header Artwork Overlay
          </label>
          <select
            value={config.heroArtwork || "none"}
            onChange={(e) => {
              const val = e.target.value as HeroArtworkId;
              updateField("heroArtwork", val === "none" ? null : val);
            }}
            className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-white/10 text-xs text-white focus:outline-none focus:border-emerald-400"
          >
            {HERO_ARTWORK_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label} ({opt.category})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Sub-links Builder */}
      <div className="p-3 rounded-xl bg-black/40 border border-white/10 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-mono uppercase text-zinc-300 font-semibold">
            Sub-Links ({subLinks.length}/12)
          </span>
          <button
            type="button"
            onClick={handleAddSubLink}
            disabled={subLinks.length >= 12}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/30 text-[11px] font-medium text-emerald-200 disabled:opacity-40 cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>Add Sub-Link</span>
          </button>
        </div>

        {subLinks.length === 0 ? (
          <p className="text-[11px] text-zinc-500">
            Add curated CTA buttons, documentation links, or downloads inside this HUB.
          </p>
        ) : (
          <div className="space-y-2">
            {subLinks.map((sub, i) => (
              <div
                key={sub.id}
                className="p-2.5 rounded-lg bg-zinc-900/90 border border-white/10 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono text-zinc-400">
                    Item #{i + 1}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <select
                      value={sub.variant || "secondary"}
                      onChange={(e) =>
                        handleUpdateSubLink(sub.id, {
                          variant: e.target.value as HubSubLink["variant"],
                        })
                      }
                      className="px-2 py-0.5 rounded bg-zinc-950 border border-white/10 text-[10px] font-mono text-zinc-200"
                    >
                      <option value="primary">Primary Accent</option>
                      <option value="secondary">Surface Card</option>
                      <option value="outline">Outline</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleRemoveSubLink(sub.id)}
                      className="p-1 text-zinc-400 hover:text-rose-400 cursor-pointer"
                      aria-label="Remove sub-link"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  <input
                    type="text"
                    value={sub.label}
                    onChange={(e) => handleUpdateSubLink(sub.id, { label: e.target.value })}
                    placeholder="Button label"
                    maxLength={80}
                    className="px-2.5 py-1.5 rounded bg-zinc-950 border border-white/10 text-xs text-white placeholder-zinc-600 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={sub.sublabel || ""}
                    onChange={(e) =>
                      handleUpdateSubLink(sub.id, { sublabel: e.target.value || null })
                    }
                    placeholder="Short subtitle (optional)"
                    maxLength={120}
                    className="px-2.5 py-1.5 rounded bg-zinc-950 border border-white/10 text-xs text-white placeholder-zinc-600 focus:outline-none"
                  />
                </div>
                <input
                  type="url"
                  value={sub.url}
                  onChange={(e) => handleUpdateSubLink(sub.id, { url: e.target.value })}
                  placeholder="https://example.com/resource"
                  className="w-full px-2.5 py-1.5 rounded bg-zinc-950 border border-white/10 text-xs font-mono text-white placeholder-zinc-600 focus:outline-none"
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* YouTube & Code Snippet */}
      <div className="grid grid-cols-1 gap-2.5">
        <div>
          <label className="flex items-center gap-1.5 text-[11px] font-mono uppercase text-zinc-300 mb-1">
            <Video className="w-3.5 h-3.5 text-rose-400" />
            <span>Embedded YouTube Video URL (Optional)</span>
          </label>
          <input
            type="url"
            value={config.youtubeUrl || ""}
            onChange={(e) => updateField("youtubeUrl", e.target.value || null)}
            placeholder="https://youtube.com/watch?v=..."
            className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-white/10 text-xs font-mono text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-400"
          />
        </div>

        <div className="p-3 rounded-xl bg-black/40 border border-white/10 space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase text-zinc-300 font-semibold">
            <Code2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>Copyable Code / Command Block (Optional)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={config.codeTitle || ""}
              onChange={(e) => updateField("codeTitle", e.target.value || null)}
              placeholder="Snippet title (e.g. Quick Install)"
              maxLength={80}
              className="px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-white/10 text-xs text-white placeholder-zinc-600 focus:outline-none"
            />
            <input
              type="text"
              value={config.codeLanguage || ""}
              onChange={(e) => updateField("codeLanguage", e.target.value || null)}
              placeholder="Language (bash, ts, sql)"
              maxLength={24}
              className="px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-white/10 text-xs font-mono text-white placeholder-zinc-600 focus:outline-none"
            />
          </div>
          <textarea
            rows={3}
            maxLength={1500}
            value={config.codeText || ""}
            onChange={(e) => updateField("codeText", e.target.value || null)}
            placeholder="npx create-my-kit@latest"
            className="w-full px-2.5 py-2 rounded-lg bg-zinc-950 border border-white/10 text-xs font-mono text-emerald-200 placeholder-zinc-600 focus:outline-none"
          />
        </div>
      </div>

      {/* Image Gallery Builder */}
      <div className="p-3 rounded-xl bg-black/40 border border-white/10 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase text-zinc-300 font-semibold">
            <ImageIcon className="w-3.5 h-3.5 text-sky-400" />
            <span>Gallery Images ({gallery.length}/8)</span>
          </span>
          <button
            type="button"
            onClick={handleAddGalleryItem}
            disabled={gallery.length >= 8}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-zinc-800 hover:bg-zinc-700 border border-white/10 text-[11px] font-medium text-zinc-200 disabled:opacity-40 cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>Add Image</span>
          </button>
        </div>

        {gallery.map((img, i) => (
          <div
            key={img.id}
            className="p-2 rounded-lg bg-zinc-900/90 border border-white/10 flex flex-col sm:flex-row gap-2 items-start sm:items-center"
          >
            <span className="text-[10px] font-mono text-zinc-500 shrink-0">
              #{i + 1}
            </span>
            <input
              type="url"
              value={img.imageUrl}
              onChange={(e) => handleUpdateGalleryItem(img.id, { imageUrl: e.target.value })}
              placeholder="https://... image URL"
              className="flex-1 w-full px-2.5 py-1 rounded bg-zinc-950 border border-white/10 text-xs font-mono text-white placeholder-zinc-600 focus:outline-none"
            />
            <input
              type="text"
              value={img.caption || ""}
              onChange={(e) =>
                handleUpdateGalleryItem(img.id, { caption: e.target.value || null })
              }
              placeholder="Caption (optional)"
              maxLength={160}
              className="w-full sm:w-40 px-2.5 py-1 rounded bg-zinc-950 border border-white/10 text-xs text-white placeholder-zinc-600 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => handleRemoveGalleryItem(img.id)}
              className="p-1 text-zinc-400 hover:text-rose-400 cursor-pointer shrink-0"
              aria-label="Remove gallery image"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
