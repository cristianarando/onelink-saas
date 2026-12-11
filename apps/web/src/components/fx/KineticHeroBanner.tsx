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
  accentColor = "#10b981",
  compactPreview = false,
  className = "",
}: KineticHeroBannerProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const safeBanner = isSafeWallpaperUrl(heroBannerUrl) ? heroBannerUrl : null;
  const showImage = Boolean(safeBanner && !imgFailed);
  const glowA = hexToRgba(accentColor, 0.24) || "rgba(16, 185, 129, 0.24)";
  const glowB = hexToRgba(accentColor, 0.1) || "rgba(16, 185, 129, 0.1)";
  const hasExplicitWidth = /(?:^|\s)(?:[a-z0-9-]+:)*w-/.test(className);
  const sizingClass = showImage
    ? compactPreview
      ? "h-28"
      : "h-[min(28vh,13rem)] sm:h-[min(34vh,16rem)]"
    : compactPreview
      ? "aspect-[3.25/1] min-h-[86px] max-h-[104px]"
      : "aspect-[3.25/1] min-h-[96px] max-h-[118px]";
  const bottomFadeMask = showImage
    ? "linear-gradient(180deg, rgba(0,0,0,1) 52%, rgba(0,0,0,0.68) 78%, rgba(0,0,0,0) 100%)"
    : "linear-gradient(180deg, rgba(0,0,0,1) 24%, rgba(0,0,0,0.72) 60%, rgba(0,0,0,0) 100%)";

  return (
    <div
      aria-hidden="true"
      className={`relative overflow-hidden ${hasExplicitWidth ? "" : "w-full"} ${sizingClass} ${className}`}
      style={{
        WebkitMaskImage: bottomFadeMask,
        maskImage: bottomFadeMask,
      }}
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
            backgroundImage: `radial-gradient(ellipse 68% 90% at 24% 18%, ${glowA}, transparent 72%), radial-gradient(ellipse 64% 85% at 78% 12%, ${glowB}, transparent 70%)`,
          }}
        />
      )}

      {/* Subtle architectural scanline sheen */}
      <div
        className="pointer-events-none absolute inset-0 opacity-15"
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(255,255,255,0.035) 4px)",
        }}
      />
    </div>
  );
}
