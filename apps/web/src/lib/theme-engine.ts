import type { CSSProperties } from "react";
import { sanitizeProWidgetsConfig, type ProWidgetsConfig } from "@repo/shared";
import {
  getContrastRatio,
  isLightColor,
  resolveBodyFontFamily,
  resolveThemeFontFamily,
  suggestAccessibleTextColor,
} from "./theme-contrast";

export {
  getContrastRatio,
  isLightColor,
  resolveBodyFontFamily,
  resolveThemeFontFamily,
  suggestAccessibleTextColor,
};

export interface SurfaceThemeInput {
  bgType?: string | null;
  bgValue?: string | null;
  bgPattern?: string | null;
  bgScrimOpacity?: number | null;
  bgBlur?: number | null;
  cardStyle?: string | null;
  heroArtwork?: string | null;
  accentColor?: string | null;
  particleEffect?: string | null;
  titleEffect?: string | null;
  heroStyle?: string | null;
  heroBannerUrl?: string | null;
  socialStyle?: string | null;
  scrollAutoActivate?: boolean | null;
  stickyMobileBar?: boolean | null;
  layoutMode?: string | null;
  enablePublicFilters?: boolean | null;
  proWidgets?: ProWidgetsConfig | null;
  btnStyle?: string | null;
  btnColor?: string | null;
  btnTextColor?: string | null;
  textColor?: string | null;
  btnRadius?: number | null;
  fontFamily?: string | null;
}

export interface ResolvedSurfaceTheme {
  bgValue: string;
  bgPattern: string;
  bgScrimOpacity: number;
  bgBlur: number;
  cardStyle: string;
  heroArtwork: string;
  accentColor: string;
  particleEffect: string;
  titleEffect: string;
  heroStyle: string;
  heroBannerUrl: string | null;
  socialStyle: string;
  scrollAutoActivate: boolean;
  stickyMobileBar: boolean;
  layoutMode: string;
  enablePublicFilters: boolean;
  proWidgets: ProWidgetsConfig;
  isImage: boolean;
  isGradient: boolean;
  isPageLight: boolean;
  btnStyle: string;
  btnColor: string;
  btnTextColor: string;
  btnRadius: number;
  textColor: string;
  fontFamily: string;
  headingFontFamily: string;
  bodyFontFamily: string;
  isEffectiveBtnLight: boolean;
}

export interface SurfaceButtonStyleResult {
  style: CSSProperties;
  effectiveTextColor: string;
  effectiveSurfaceColor: string;
  isEffectiveBtnLight: boolean;
}

export interface SubstrateBackgroundLayers {
  containerStyle: CSSProperties;
  wallpaperStyle: CSSProperties | null;
  scrimStyle: CSSProperties | null;
  patternStyle: CSSProperties | null;
}

/**
 * Validates that a custom wallpaper URL uses a safe credential-free http(s) URL
 * with no CSS injection characters.
 */
export function isSafeWallpaperUrl(url?: string | null): boolean {
  if (!url) return false;
  const raw = url.trim();
  const lower = raw.toLowerCase();
  if (
    !raw ||
    /[;{}]/.test(raw) ||
    lower.includes("javascript:") ||
    lower.includes("data:") ||
    lower.includes("@import") ||
    lower.includes("expression(")
  ) {
    return false;
  }
  try {
    const parsed = new URL(raw);
    return (
      (parsed.protocol === "https:" || parsed.protocol === "http:") &&
      !parsed.username &&
      !parsed.password
    );
  } catch {
    return false;
  }
}

/**
 * Converts a #RGB, #RRGGBB, rgb(...), or rgba(...) color string into an rgba() string.
 */
export function hexToRgba(
  color: string | null | undefined,
  alpha: number
): string | null {
  if (!color) return null;
  const clampedAlpha = Math.min(1, Math.max(0, alpha));
  const c = color.trim().toLowerCase();

  if (c.startsWith("#")) {
    let hex = c.slice(1);
    if (hex.length === 3) {
      hex = hex
        .split("")
        .map((ch) => ch + ch)
        .join("");
    }
    if (hex.length >= 6) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
        return `rgba(${r}, ${g}, ${b}, ${clampedAlpha})`;
      }
    }
    return null;
  }

  if (c.startsWith("rgb")) {
    const parts = c.match(/\d+(\.\d+)?/g);
    if (parts && parts.length >= 3) {
      const r = Math.min(255, Math.max(0, Math.round(parseFloat(parts[0]))));
      const g = Math.min(255, Math.max(0, Math.round(parseFloat(parts[1]))));
      const b = Math.min(255, Math.max(0, Math.round(parseFloat(parts[2]))));
      return `rgba(${r}, ${g}, ${b}, ${clampedAlpha})`;
    }
  }

  return null;
}

/**
 * Normalizes theme tokens across Server Components, public LinkPill rows, and Studio PhonePreview.
 */
export function resolveSurfaceTheme(
  theme?: SurfaceThemeInput | null
): ResolvedSurfaceTheme {
  const bgValue = theme?.bgValue?.trim() || "#09090b";
  const isImage =
    theme?.bgType === "IMAGE" ||
    bgValue.startsWith("http://") ||
    bgValue.startsWith("https://");
  const isGradient =
    !isImage &&
    (theme?.bgType === "GRADIENT" || bgValue.includes("gradient"));
  const isPageLight = isImage ? false : isLightColor(bgValue);

  const btnStyle = (theme?.btnStyle || "FILLED").toUpperCase();
  const btnColor = theme?.btnColor?.trim() || "#27272a";
  const btnTextColor = theme?.btnTextColor?.trim() || "#ffffff";
  const btnRadius =
    typeof theme?.btnRadius === "number"
      ? theme.btnRadius
      : btnStyle === "ROUNDED"
        ? 9999
        : 12;

  const textColor = theme?.textColor?.trim() || "#fafafa";
  const fontFamily = resolveThemeFontFamily(theme?.fontFamily);
  const headingFontFamily = fontFamily;
  const bodyFontFamily = resolveBodyFontFamily(theme?.fontFamily);
  const bgPattern = (theme?.bgPattern || "MINIMAL").toUpperCase();
  const bgScrimOpacity =
    typeof theme?.bgScrimOpacity === "number"
      ? Math.min(95, Math.max(0, Math.round(theme.bgScrimOpacity)))
      : 62;
  const bgBlur =
    typeof theme?.bgBlur === "number"
      ? Math.min(24, Math.max(0, Math.round(theme.bgBlur)))
      : 0;
  const cardStyle = (theme?.cardStyle || "DEFAULT").toUpperCase();
  const heroArtwork = theme?.heroArtwork?.trim() || "none";
  const rawBtnHex = !btnColor.toLowerCase().startsWith("rgba") ? btnColor : null;
  const accentColor = theme?.accentColor?.trim() || rawBtnHex || "#10b981";
  const particleEffect = (theme?.particleEffect || "NONE").toUpperCase();
  const titleEffect = (theme?.titleEffect || "STATIC").toUpperCase();
  const heroStyle = (theme?.heroStyle || "COMPACT").toUpperCase();
  const heroBannerUrl =
    typeof theme?.heroBannerUrl === "string" &&
    theme.heroBannerUrl.trim().length > 0
      ? theme.heroBannerUrl.trim()
      : null;
  const socialStyle = (theme?.socialStyle || "DEFAULT").toUpperCase();
  const scrollAutoActivate = Boolean(theme?.scrollAutoActivate);
  const stickyMobileBar = Boolean(theme?.stickyMobileBar);
  const rawLayout = (theme?.layoutMode || "CLASSIC").toUpperCase();
  const layoutMode = ["CLASSIC", "BENTO", "GROUPED", "LIST"].includes(rawLayout)
    ? rawLayout
    : "CLASSIC";
  const enablePublicFilters = Boolean(theme?.enablePublicFilters);
  const proWidgets = sanitizeProWidgetsConfig(theme?.proWidgets);

  const isEffectiveBtnLight =
    cardStyle === "MINIMAL" || cardStyle === "GLASS"
      ? isPageLight
      : cardStyle === "KINETIC_SLASH"
        ? btnColor.toLowerCase().startsWith("rgba")
          ? isPageLight
          : isLightColor(btnColor)
        : btnStyle === "OUTLINE" || btnStyle === "GLASS"
          ? isPageLight
          : isLightColor(btnColor);

  return {
    bgValue,
    bgPattern,
    bgScrimOpacity,
    bgBlur,
    cardStyle,
    heroArtwork,
    accentColor,
    particleEffect,
    titleEffect,
    heroStyle,
    heroBannerUrl,
    socialStyle,
    scrollAutoActivate,
    stickyMobileBar,
    layoutMode,
    enablePublicFilters,
    proWidgets,
    isImage,
    isGradient,
    isPageLight,
    btnStyle,
    btnColor,
    btnTextColor,
    btnRadius,
    textColor,
    fontFamily,
    headingFontFamily,
    bodyFontFamily,
    isEffectiveBtnLight,
  };
}

/**
 * Builds an accessible pill surface derived from the active theme accent instead of hardcoded status hues.
 */
export function getThemeAccentPillStyle(
  accentColor: string | null | undefined,
  isSurfaceLight: boolean,
  fallbackTextColor: string
): CSSProperties {
  const accent = accentColor?.trim() || fallbackTextColor;
  const surfaceRef = isSurfaceLight ? "#ffffff" : "#121215";
  const ink =
    getContrastRatio(accent, surfaceRef) >= 4.5 ? accent : fallbackTextColor;
  const fill =
    hexToRgba(accent, isSurfaceLight ? 0.12 : 0.14) ||
    (isSurfaceLight ? "rgba(15, 23, 42, 0.08)" : "rgba(255, 255, 255, 0.12)");
  const border =
    hexToRgba(accent, isSurfaceLight ? 0.34 : 0.38) ||
    (isSurfaceLight ? "rgba(15, 23, 42, 0.22)" : "rgba(255, 255, 255, 0.26)");

  return {
    backgroundColor: fill,
    borderColor: border,
    color: ink,
  };
}

/**
 * Returns a consistent Spotlight ring/glow shadow bound to the active theme accent.
 */
export function getThemeSpotlightShadow(
  accentColor: string | null | undefined
): string {
  const accent = accentColor?.trim() || "#fafafa";
  const ring = hexToRgba(accent, 0.58) || accent;
  const glow = hexToRgba(accent, 0.16) || "rgba(0, 0, 0, 0.28)";
  return `0 0 0 1px ${ring}, 0 10px 26px ${glow}`;
}

/**
 * Generates pure CSS base container, blurred wallpaper, scrim, and procedural pattern layers.
 */
export function getSubstrateBackgroundLayers(
  theme?: SurfaceThemeInput | null
): SubstrateBackgroundLayers {
  const resolved = resolveSurfaceTheme(theme);
  const {
    bgValue,
    bgPattern,
    bgScrimOpacity,
    bgBlur,
    accentColor,
    btnColor,
    isImage,
    isGradient,
    isPageLight,
  } = resolved;

  const containerStyle: CSSProperties = isImage
    ? { backgroundColor: "#09090b" }
    : isGradient
      ? { backgroundImage: bgValue, backgroundColor: "#09090b" }
      : { backgroundColor: bgValue };

  let wallpaperStyle: CSSProperties | null = null;
  let scrimStyle: CSSProperties | null = null;

  if (isImage && isSafeWallpaperUrl(bgValue)) {
    const escapedUrl = bgValue.replace(/"/g, "%22").replace(/\)/g, "%29");
    wallpaperStyle = {
      backgroundImage: `url("${escapedUrl}")`,
      backgroundSize: "cover",
      backgroundPosition: "center",
      ...(bgBlur > 0
        ? {
            filter: `blur(${bgBlur}px)`,
            transform: "scale(1.06)",
          }
        : {}),
    };

    const scrimAlpha = bgScrimOpacity / 100;
    const topAlpha = Math.max(0, scrimAlpha - 0.12).toFixed(3);
    const bottomAlpha = Math.min(0.95, scrimAlpha + 0.14).toFixed(3);
    scrimStyle = {
      backgroundImage: `linear-gradient(180deg, rgba(9, 9, 11, ${topAlpha}) 0%, rgba(9, 9, 11, ${bottomAlpha}) 100%)`,
    };
  }

  const patternAccent = accentColor || btnColor || "#10b981";
  let patternStyle: CSSProperties | null = null;

  if (bgPattern === "AURORA") {
    const primaryGlow =
      hexToRgba(patternAccent, isPageLight ? 0.18 : 0.24) ||
      "rgba(16, 185, 129, 0.22)";
    const secondaryGlow =
      hexToRgba(patternAccent, isPageLight ? 0.11 : 0.14) ||
      "rgba(56, 189, 248, 0.14)";
    patternStyle = {
      backgroundImage: `radial-gradient(ellipse 65% 45% at 15% 12%, ${primaryGlow} 0%, transparent 70%), radial-gradient(ellipse 60% 45% at 88% 85%, ${secondaryGlow} 0%, transparent 70%)`,
    };
  } else if (bgPattern === "GRID") {
    const gridInk =
      hexToRgba(patternAccent, isPageLight ? 0.12 : 0.13) ||
      (isPageLight ? "rgba(15, 23, 42, 0.1)" : "rgba(255, 255, 255, 0.08)");
    patternStyle = {
      backgroundImage: `linear-gradient(to right, ${gridInk} 1px, transparent 1px), linear-gradient(to bottom, ${gridInk} 1px, transparent 1px)`,
      backgroundSize: "28px 28px",
    };
  } else if (bgPattern === "DOTS") {
    const dotInk =
      hexToRgba(patternAccent, isPageLight ? 0.24 : 0.22) ||
      (isPageLight ? "rgba(15, 23, 42, 0.2)" : "rgba(255, 255, 255, 0.18)");
    patternStyle = {
      backgroundImage: `radial-gradient(${dotInk} 1.25px, transparent 1.25px)`,
      backgroundSize: "20px 20px",
    };
  } else if (bgPattern === "CONTOUR") {
    const ringInk =
      hexToRgba(patternAccent, isPageLight ? 0.085 : 0.075) ||
      (isPageLight ? "rgba(15, 23, 42, 0.08)" : "rgba(250, 250, 250, 0.07)");
    const faintRingInk =
      hexToRgba(patternAccent, isPageLight ? 0.04 : 0.038) ||
      "rgba(250, 250, 250, 0.035)";
    const centerVeil = isPageLight
      ? "rgba(255, 255, 255, 0.45)"
      : "rgba(9, 9, 11, 0.56)";
    patternStyle = {
      backgroundImage: `radial-gradient(ellipse 68% 74% at 50% 42%, ${centerVeil} 0%, transparent 100%), repeating-radial-gradient(circle at 18% 22%, transparent 0, transparent 22px, ${ringInk} 23px, transparent 24px), repeating-radial-gradient(circle at 84% 78%, transparent 0, transparent 28px, ${faintRingInk} 29px, transparent 30px)`,
    };
  }

  return {
    containerStyle,
    wallpaperStyle,
    scrimStyle,
    patternStyle,
  };
}

/**
 * Computes consistent button surface styles and legible foreground text across
 * cardStyle overrides and FILLED, ROUNDED, OUTLINE, GLASS, and SHADOW variants.
 */
export function getSurfaceButtonStyle(
  theme?: SurfaceThemeInput | null
): SurfaceButtonStyleResult {
  const resolved = resolveSurfaceTheme(theme);
  const {
    bgValue,
    cardStyle,
    accentColor,
    isPageLight,
    btnStyle,
    btnColor,
    btnTextColor,
    btnRadius,
    textColor,
    isEffectiveBtnLight,
  } = resolved;

  const baseRadius = `${btnRadius}px`;

  if (cardStyle === "GLASS") {
    const glassBg =
      (btnColor.toLowerCase().startsWith("rgba") ? btnColor : null) ||
      hexToRgba(accentColor || btnColor, isPageLight ? 0.14 : 0.16) ||
      (isPageLight ? "rgba(255, 255, 255, 0.65)" : "rgba(255, 255, 255, 0.14)");
    const effectiveTextColor =
      getContrastRatio(btnTextColor, glassBg, bgValue) >= 3
        ? btnTextColor
        : getContrastRatio(textColor, glassBg, bgValue) >= 3
          ? textColor
          : suggestAccessibleTextColor(bgValue);

    return {
      effectiveTextColor,
      effectiveSurfaceColor: glassBg,
      isEffectiveBtnLight: isPageLight,
      style: {
        backgroundColor: glassBg,
        color: effectiveTextColor,
        borderRadius: baseRadius,
        border: isPageLight
          ? "1px solid rgba(15, 23, 42, 0.14)"
          : "1px solid rgba(255, 255, 255, 0.24)",
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
        boxShadow: isPageLight
          ? "0 8px 24px rgba(15, 23, 42, 0.08)"
          : "0 8px 24px rgba(0, 0, 0, 0.22)",
      },
    };
  }

  if (cardStyle === "BORDERED") {
    const elevatedSurface = isPageLight
      ? "rgba(255, 255, 255, 0.92)"
      : btnStyle === "OUTLINE"
        ? "rgba(24, 24, 27, 0.72)"
        : hexToRgba(btnColor, 0.88) || "rgba(24, 24, 27, 0.88)";
    const borderTint =
      hexToRgba(accentColor || btnColor, 0.55) ||
      (isPageLight ? "rgba(15, 23, 42, 0.25)" : "rgba(255, 255, 255, 0.28)");
    const effectiveTextColor =
      getContrastRatio(btnTextColor, elevatedSurface, bgValue) >= 4.5
        ? btnTextColor
        : suggestAccessibleTextColor(elevatedSurface, bgValue);

    return {
      effectiveTextColor,
      effectiveSurfaceColor: elevatedSurface,
      isEffectiveBtnLight: isLightColor(elevatedSurface),
      style: {
        backgroundColor: elevatedSurface,
        color: effectiveTextColor,
        borderRadius: baseRadius,
        border: `1.5px solid ${borderTint}`,
        boxShadow: isPageLight
          ? "0 2px 10px rgba(15, 23, 42, 0.06)"
          : "0 4px 16px rgba(0, 0, 0, 0.22)",
      },
    };
  }

  if (cardStyle === "MINIMAL") {
    const minimalBg = isPageLight
      ? "rgba(15, 23, 42, 0.04)"
      : "rgba(255, 255, 255, 0.05)";
    const minimalBorder = isPageLight
      ? "1px solid rgba(15, 23, 42, 0.1)"
      : "1px solid rgba(255, 255, 255, 0.12)";
    const effectiveTextColor =
      getContrastRatio(btnTextColor, minimalBg, bgValue) >= 4.5
        ? btnTextColor
        : getContrastRatio(textColor, minimalBg, bgValue) >= 4.5
          ? textColor
          : suggestAccessibleTextColor(minimalBg, bgValue);

    return {
      effectiveTextColor,
      effectiveSurfaceColor: minimalBg,
      isEffectiveBtnLight: isPageLight,
      style: {
        backgroundColor: minimalBg,
        color: effectiveTextColor,
        borderRadius: baseRadius,
        border: minimalBorder,
      },
    };
  }

  if (cardStyle === "NEO_BRUTALIST") {
    const neoSurface = btnColor.toLowerCase().startsWith("rgba")
      ? isPageLight
        ? "#ffffff"
        : "#18181b"
      : btnColor;
    const hardInk = isPageLight ? "#09090b" : accentColor || "#fafafa";
    const effectiveTextColor =
      getContrastRatio(btnTextColor, neoSurface, bgValue) >= 3
        ? btnTextColor
        : suggestAccessibleTextColor(neoSurface, bgValue);

    return {
      effectiveTextColor,
      effectiveSurfaceColor: neoSurface,
      isEffectiveBtnLight: isLightColor(neoSurface),
      style: {
        backgroundColor: neoSurface,
        color: effectiveTextColor,
        borderRadius: baseRadius,
        border: `2px solid ${hardInk}`,
        boxShadow: `4px 4px 0px ${hardInk}`,
      },
    };
  }

  if (cardStyle === "KINETIC_SLASH") {
    const kineticSurface = btnColor.toLowerCase().startsWith("rgba")
      ? isPageLight
        ? "#ffffff"
        : "#121215"
      : btnColor;
    const sharpRadius = `${Math.min(btnRadius, 6)}px`;
    const subtleEdge = isPageLight
      ? "rgba(15, 23, 42, 0.14)"
      : "rgba(255, 255, 255, 0.12)";
    const effectiveTextColor =
      getContrastRatio(btnTextColor, kineticSurface, bgValue) >= 4.5
        ? btnTextColor
        : suggestAccessibleTextColor(kineticSurface, bgValue);

    return {
      effectiveTextColor,
      effectiveSurfaceColor: kineticSurface,
      isEffectiveBtnLight: isLightColor(kineticSurface),
      style: {
        backgroundColor: kineticSurface,
        color: effectiveTextColor,
        borderRadius: sharpRadius,
        borderTop: `1px solid ${subtleEdge}`,
        borderRight: `1px solid ${subtleEdge}`,
        borderBottom: `1px solid ${subtleEdge}`,
        borderLeft: `3px solid ${accentColor || "#10b981"}`,
        boxShadow: isPageLight
          ? "0 4px 14px rgba(15, 23, 42, 0.06)"
          : "0 6px 18px rgba(0, 0, 0, 0.35)",
      },
    };
  }

  if (btnStyle === "OUTLINE") {
    const effectiveTextColor =
      getContrastRatio(btnTextColor, bgValue) >= 3
        ? btnTextColor
        : getContrastRatio(btnColor, bgValue) >= 3
          ? btnColor
          : suggestAccessibleTextColor(bgValue);

    return {
      effectiveTextColor,
      effectiveSurfaceColor: bgValue,
      isEffectiveBtnLight,
      style: {
        backgroundColor: "transparent",
        borderColor: btnColor,
        color: effectiveTextColor,
        borderWidth: "1.5px",
        borderStyle: "solid",
        borderRadius: baseRadius,
      },
    };
  }

  if (btnStyle === "GLASS") {
    const customGlass = btnColor.toLowerCase().startsWith("rgba")
      ? btnColor
      : hexToRgba(btnColor, isPageLight ? 0.22 : 0.24);
    const glassBg =
      customGlass ??
      (isPageLight
        ? "rgba(255, 255, 255, 0.55)"
        : "rgba(255, 255, 255, 0.14)");

    return {
      effectiveTextColor: btnTextColor,
      effectiveSurfaceColor: glassBg,
      isEffectiveBtnLight,
      style: {
        backgroundColor: glassBg,
        color: btnTextColor,
        borderRadius: baseRadius,
        border: isPageLight
          ? "1px solid rgba(0, 0, 0, 0.14)"
          : "1px solid rgba(255, 255, 255, 0.24)",
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
        boxShadow: "0 8px 24px rgba(0, 0, 0, 0.18)",
      },
    };
  }

  if (btnStyle === "SHADOW") {
    const hardInk = isPageLight ? "#09090b" : "rgba(255, 255, 255, 0.85)";
    return {
      effectiveTextColor: btnTextColor,
      effectiveSurfaceColor: btnColor,
      isEffectiveBtnLight,
      style: {
        backgroundColor: btnColor,
        color: btnTextColor,
        borderRadius: baseRadius,
        border: `2px solid ${hardInk}`,
        boxShadow: `4px 4px 0px ${hardInk}`,
      },
    };
  }

  return {
    effectiveTextColor: btnTextColor,
    effectiveSurfaceColor: btnColor,
    isEffectiveBtnLight,
    style: {
      backgroundColor: btnColor,
      color: btnTextColor,
      borderRadius: baseRadius,
      border:
        isEffectiveBtnLight && isPageLight
          ? "1px solid rgba(0, 0, 0, 0.12)"
          : "1px solid rgba(255, 255, 255, 0.1)",
      boxShadow:
        isEffectiveBtnLight && isPageLight
          ? "0 1px 3px rgba(0, 0, 0, 0.05)"
          : undefined,
    },
  };
}
