import type { CSSProperties } from "react";
import {
  getContrastRatio,
  isLightColor,
  resolveThemeFontFamily,
  suggestAccessibleTextColor,
} from "./theme-contrast";

export {
  getContrastRatio,
  isLightColor,
  resolveThemeFontFamily,
  suggestAccessibleTextColor,
};

export interface SurfaceThemeInput {
  bgType?: string | null;
  bgValue?: string | null;
  btnStyle?: string | null;
  btnColor?: string | null;
  btnTextColor?: string | null;
  textColor?: string | null;
  btnRadius?: number | null;
  fontFamily?: string | null;
}

export interface ResolvedSurfaceTheme {
  bgValue: string;
  isImage: boolean;
  isGradient: boolean;
  isPageLight: boolean;
  btnStyle: string;
  btnColor: string;
  btnTextColor: string;
  btnRadius: number;
  textColor: string;
  fontFamily: string;
  isEffectiveBtnLight: boolean;
}

export interface SurfaceButtonStyleResult {
  style: CSSProperties;
  effectiveTextColor: string;
  isEffectiveBtnLight: boolean;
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
  const isEffectiveBtnLight =
    btnStyle === "OUTLINE" || btnStyle === "GLASS"
      ? isPageLight
      : isLightColor(btnColor);

  return {
    bgValue,
    isImage,
    isGradient,
    isPageLight,
    btnStyle,
    btnColor,
    btnTextColor,
    btnRadius,
    textColor,
    fontFamily,
    isEffectiveBtnLight,
  };
}

/**
 * Computes consistent button surface styles and legible foreground text across
 * FILLED, ROUNDED, OUTLINE, GLASS, and SHADOW variants.
 */
export function getSurfaceButtonStyle(
  theme?: SurfaceThemeInput | null
): SurfaceButtonStyleResult {
  const resolved = resolveSurfaceTheme(theme);
  const {
    bgValue,
    isPageLight,
    btnStyle,
    btnColor,
    btnTextColor,
    btnRadius,
    isEffectiveBtnLight,
  } = resolved;

  const baseRadius = `${btnRadius}px`;

  if (btnStyle === "OUTLINE") {
    const effectiveTextColor =
      getContrastRatio(btnTextColor, bgValue) >= 3
        ? btnTextColor
        : getContrastRatio(btnColor, bgValue) >= 3
          ? btnColor
          : suggestAccessibleTextColor(bgValue);

    return {
      effectiveTextColor,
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
