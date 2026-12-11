"use client";

import React, { useState } from "react";
import { hexToRgba, isSafeWallpaperUrl } from "@/lib/theme-engine";

export interface KineticHeroBannerProps {
  heroBannerUrl?: string | null;
  displayName: string;
  canvasColor?: string;
  accentColor?: string | null;
  compactPreview?: boolean;
  className?: string;
}

export function KineticHeroBanner({
  heroBannerUrl,
  displayName,
  canvasColor = "#09090b",
  accentColor = "#10b981",
  compactPreview = false,
  className = "",
}: KineticHeroBannerProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const safeBanner = isSafeWallpaperUrl(heroBannerUrl) ? heroBannerUrl : null;
  const showImage = Boolean(safeBanner && !imgFailed);
  const safeCanvas = canvasColor.trim().startsWith("linear-gradient")
    ? "rgba(9, 9, 11, 0.96)"
    : canvasColor;
  const glowA = hexToRgba(accentColor, 0.34) || "rgba(16, 185, 129, 0.34)";
  const glowB = hexToRgba(accentColor, 0.16) || "rgba(16, 185, 129, 0.16)";

  return (
    <div
      aria-hidden="true"
      className={`relative w-full overflow-hidden ${
        compactPreview
          ? "h-24"
          : "h-[min(34vh,17rem)] sm:h-[min(42vh,22rem)]"
      } ${className}`}
      style={{ backgroundColor: safeCanvas }}
    >
      {showImage && safeBanner ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={safeBanner}
          alt={`${displayName} editorial backdrop`}
          loading="eager"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover object-center opacity-85"
        />
      ) : (
        <div
          className="h-full w-full"
          style={{
            backgroundImage: `radial-gradient(ellipse 75% 85% at 24% 25%, ${glowA}, transparent 70%), radial-gradient(ellipse 70% 80% at 80% 20%, ${glowB}, transparent 68%)`,
          }}
        />
      )}

      {/* Subtle architectural scanline sheen */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(255,255,255,0.04) 4px)",
        }}
      />

      {/* Smooth 55% bottom melt into page canvas */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%]"
        style={{
          backgroundImage: `linear-gradient(180deg, transparent 0%, ${safeCanvas} 92%)`,
        }}
      />
    </div>
  );
}
