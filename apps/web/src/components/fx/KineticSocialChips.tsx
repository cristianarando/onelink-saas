"use client";

import React from "react";
import { SocialPlatformGlyph } from "@/components/profile/SocialIcon";

export interface KineticSocialChipItem {
  id: string;
  platform: string;
  url: string;
  isActive?: boolean;
}

export interface KineticSocialChipsProps {
  socials: KineticSocialChipItem[];
  mode?: "KINETIC_STATIC" | "KINETIC_WAVE" | string;
  accentColor?: string | null;
  isPageLight?: boolean;
  compact?: boolean;
  className?: string;
}

function formatSocialUrl(platform: string, rawUrl: string): string {
  const clean = rawUrl.trim();
  if (/^https?:\/\//i.test(clean)) return clean;
  if (platform.toUpperCase() === "EMAIL") {
    return /^mailto:/i.test(clean) ? clean : `mailto:${clean}`;
  }
  return `https://${clean}`;
}

export function KineticSocialChips({
  socials,
  mode = "KINETIC_STATIC",
  accentColor = "#10b981",
  isPageLight = false,
  compact = false,
  className = "",
}: KineticSocialChipsProps) {
  const visible = socials.filter((s) => s.isActive !== false);
  if (visible.length === 0) return null;

  const accent = accentColor?.trim() || "#10b981";
  const isWave = mode.toUpperCase() === "KINETIC_WAVE";

  return (
    <div
      className={`flex items-center justify-center flex-wrap ${
        compact ? "gap-2" : "gap-2.5"
      } ${className}`}
      aria-label="Social profiles"
    >
      {visible.map((social, idx) => (
        <a
          key={social.id}
          href={formatSocialUrl(social.platform, social.url)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${social.platform} Profile`}
          title={social.platform}
          style={{
            transform: "skewX(-6deg)",
            borderBottom: `3px solid ${accent}`,
            outlineColor: accent,
            animationDelay: isWave ? `${idx * 110}ms` : undefined,
          }}
          className={`flex items-center justify-center rounded-sm border transition-all duration-150 hover:-translate-y-0.5 scroll-mt-20 focus-visible:outline-2 focus-visible:outline-offset-2 ${
            compact ? "w-8 h-8" : "w-10 h-10"
          } ${
            isPageLight
              ? "bg-white/90 border-black/15 text-zinc-900 hover:bg-zinc-950 hover:text-white shadow-xs"
              : "bg-zinc-900/85 border-white/15 text-zinc-100 hover:bg-white hover:text-zinc-950 shadow-sm"
          } ${isWave ? "ol-kinetic-wave-chip" : ""}`}
        >
          <span
            className="flex items-center justify-center"
            style={{ transform: "skewX(6deg)" }}
          >
            <SocialPlatformGlyph platform={social.platform} />
          </span>
        </a>
      ))}
    </div>
  );
}
