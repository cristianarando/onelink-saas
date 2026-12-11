"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Palette,
  Sparkles,
  Save,
  Check,
  User,
  Sliders,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  Eye,
  Layers,
  Image as ImageIcon,
  LayoutGrid,
} from "lucide-react";
import { ThemePreset, ThemePresetCard } from "@/components/studio/appearance/ThemePresetCard";
import {
  ButtonGeometrySelector,
  type ButtonSurfaceStyle,
} from "@/components/studio/appearance/ButtonGeometrySelector";
import { TypographySelector } from "@/components/studio/appearance/TypographySelector";
import { ProWidgetsSection } from "@/components/studio/appearance/ProWidgetsSection";
import { PhonePreview } from "@/components/studio/PhonePreview";
import { StudioLinkItem } from "@/components/studio/LinkCard";
import { HeroArtworkBanner } from "@/components/profile/HeroArtworkBanner";
import { HERO_ARTWORK_OPTIONS } from "@/lib/hero-artworks";
import { getSubstrateBackgroundLayers, isLightColor } from "@/lib/theme-engine";
import {
  CANONICAL_THEME_PRESETS,
  DEFAULT_PRO_WIDGETS_CONFIG,
  hasActiveProWidgets,
  sanitizeProWidgetsConfig,
  type BgPattern,
  type CardSurfaceStyle,
  type HeroArtworkId,
  type HeroStyle,
  type ParticleEffect,
  type ProfileLayoutMode,
  type ProWidgetsConfig,
  type SocialChipsStyle,
  type TitleEffect,
} from "@repo/shared";
import {
  fetchProfile,
  fetchCurrentUser,
  fetchMyProfile,
  fetchMySubscription,
  fetchProfileLinks,
  fetchSocialLinks,
  SocialLinkItem,
  apiSaveCustomTheme,
  apiUpdateProfile,
  apiCheckUsername,
} from "@/lib/api-client";

const SUBSTRATE_PATTERNS: Array<{
  id: BgPattern;
  label: string;
  description: string;
  isPro: boolean;
}> = [
  { id: "MINIMAL", label: "Minimal Clean", description: "Pure surface", isPro: false },
  { id: "AURORA", label: "Aurora Glow", description: "Soft radial nebula", isPro: true },
  { id: "GRID", label: "Arch Grid", description: "28px hairline grid", isPro: true },
  { id: "DOTS", label: "Dot Matrix", description: "20px precision dots", isPro: true },
  { id: "CONTOUR", label: "Topo Contour", description: "Layered topo rings", isPro: true },
];

const ACCENT_SWATCHES = [
  "#10b981",
  "#38bdf8",
  "#a855f7",
  "#f43f5e",
  "#f59e0b",
  "#fafafa",
];

const SECTION_JUMPS = [
  { id: "section-profile", label: "Profile" },
  { id: "section-themes", label: "Themes" },
  { id: "section-atmosphere", label: "Atmosphere" },
  { id: "section-kinetic", label: "Kinetic FX" },
  { id: "section-layout", label: "Layout" },
  { id: "section-widgets", label: "Widgets" },
  { id: "section-buttons", label: "Buttons" },
  { id: "section-typography", label: "Type" },
];

const PARTICLE_OPTIONS: Array<{ id: ParticleEffect; label: string; isPro: boolean }> = [
  { id: "NONE", label: "None", isPro: false },
  { id: "EMBERS", label: "Embers", isPro: true },
  { id: "STARFIELD", label: "Starfield", isPro: true },
  { id: "SNOW", label: "Snow", isPro: true },
  { id: "MATRIX", label: "Matrix", isPro: true },
];

const TITLE_FX_OPTIONS: Array<{ id: TitleEffect; label: string; isPro: boolean }> = [
  { id: "STATIC", label: "Static", isPro: false },
  { id: "TYPEWRITER", label: "Typewriter", isPro: true },
  { id: "GLOW", label: "Accent Glow", isPro: true },
  { id: "SHIMMER", label: "Shimmer", isPro: true },
];

const HERO_STYLE_OPTIONS: Array<{ id: HeroStyle; label: string; isPro: boolean }> = [
  { id: "COMPACT", label: "Compact Avatar", isPro: false },
  { id: "FULL_BLEED", label: "Full-Bleed Fade", isPro: true },
];

const SOCIAL_STYLE_OPTIONS: Array<{ id: SocialChipsStyle; label: string; isPro: boolean }> = [
  { id: "DEFAULT", label: "Circular Icons", isPro: false },
  { id: "KINETIC_STATIC", label: "Slant -6° Static", isPro: true },
  { id: "KINETIC_WAVE", label: "Slant -6° Wave", isPro: true },
];

const LAYOUT_MODE_OPTIONS: Array<{
  id: ProfileLayoutMode;
  label: string;
  description: string;
  isPro: boolean;
}> = [
  { id: "CLASSIC", label: "Classic Column", description: "Centered 480px stack", isPro: false },
  { id: "BENTO", label: "Desktop Bento", description: "Sticky sidebar + 3-col grid", isPro: true },
  { id: "GROUPED", label: "Grouped Sections", description: "Organized by category", isPro: true },
  { id: "LIST", label: "Compact Directory", description: "Minimal dense rows", isPro: true },
];

function normalizeHex6(color?: string | null, fallback = "#10b981"): string {
  const raw = color?.trim() || "";
  if (/^#[0-9a-fA-F]{6}$/.test(raw)) return raw;
  if (/^#[0-9a-fA-F]{3}$/.test(raw)) {
    const [, a, b, c] = raw;
    return `#${a}${a}${b}${b}${c}${c}`;
  }
  return fallback;
}

const PRESET_AVATARS = [
  {
    id: "av-1",
    label: "Studio Portrait",
    url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
  },
  {
    id: "av-2",
    label: "Tech Creator",
    url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80",
  },
  {
    id: "av-3",
    label: "Design Lead",
    url: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&auto=format&fit=crop&q=80",
  },
  {
    id: "av-4",
    label: "Developer",
    url: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=200&auto=format&fit=crop&q=80",
  },
  {
    id: "av-5",
    label: "Artist Glow",
    url: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=200&auto=format&fit=crop&q=80",
  },
  {
    id: "av-6",
    label: "Minimalist 3D",
    url: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80",
  },
];

const THEME_PRESETS: ThemePreset[] = CANONICAL_THEME_PRESETS;
const KINETIC_STARTER_PRESETS: ThemePreset[] = THEME_PRESETS.filter(
  (p) => p.cardStyle === "KINETIC_SLASH"
);

const WALLPAPER_PRESETS = [
  {
    id: "wp-concrete",
    label: "Architectural",
    url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&auto=format&fit=crop&q=80",
  },
  {
    id: "wp-nebula",
    label: "Cosmic Nebula",
    url: "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?w=1200&auto=format&fit=crop&q=80",
  },
  {
    id: "wp-mist",
    label: "Misty Peaks",
    url: "https://images.unsplash.com/photo-1519681393784-d120267933ba?w=1200&auto=format&fit=crop&q=80",
  },
  {
    id: "wp-cyber",
    label: "Cyber Grid",
    url: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=1200&auto=format&fit=crop&q=80",
  },
  {
    id: "wp-dunes",
    label: "Warm Dunes",
    url: "https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?w=1200&auto=format&fit=crop&q=80",
  },
  {
    id: "wp-ocean",
    label: "Deep Ocean",
    url: "https://images.unsplash.com/photo-1505118380757-91f5f5632de0?w=1200&auto=format&fit=crop&q=80",
  },
];

function findMatchingPreset(themeData: {
  bgValue?: string;
  btnColor?: string;
  name?: string;
  bgPattern?: string;
  cardStyle?: string;
  particleEffect?: string;
  titleEffect?: string;
  heroStyle?: string;
  socialStyle?: string;
}): ThemePreset | undefined {
  if (!themeData) return undefined;
  const bg = (themeData.bgValue || "").toLowerCase().trim();
  const btn = (themeData.btnColor || "").toLowerCase().trim();
  const name = (themeData.name || "").toLowerCase().trim();
  const pattern = (themeData.bgPattern || "MINIMAL").toUpperCase();
  const cStyle = (themeData.cardStyle || "DEFAULT").toUpperCase();
  const particle = (themeData.particleEffect || "NONE").toUpperCase();
  const titleFx = (themeData.titleEffect || "STATIC").toUpperCase();
  const hStyle = (themeData.heroStyle || "COMPACT").toUpperCase();
  const sStyle = (themeData.socialStyle || "DEFAULT").toUpperCase();

  // 1. Canonical database preset name match (only when substrate/card/FX overrides match preset)
  const matchesPresetModifiers = (preset: ThemePreset) =>
    (preset.bgPattern ?? "MINIMAL") === pattern &&
    (preset.cardStyle ?? "DEFAULT") === cStyle &&
    (preset.particleEffect ?? "NONE") === particle &&
    (preset.titleEffect ?? "STATIC") === titleFx &&
    (preset.heroStyle ?? "COMPACT") === hStyle &&
    (preset.socialStyle ?? "DEFAULT") === sStyle;

  if (name === "minimal dark" || name === "obsidian carbon") {
    const p = THEME_PRESETS.find((x) => x.id === "obsidian-carbon");
    if (p && matchesPresetModifiers(p)) return p;
  }
  if (name === "clean light" || name === "minimalist paper" || name === "alpine snow") {
    const p = THEME_PRESETS.find((x) => x.id === "minimalist-paper");
    if (p && matchesPresetModifiers(p)) return p;
  }
  if (name === "sunset aurora" || name === "sunset glow") {
    const p = THEME_PRESETS.find((x) => x.id === "sunset-aurora");
    if (p && matchesPresetModifiers(p)) return p;
  }
  if (name === "forest emerald" || name === "emerald forest") {
    const p = THEME_PRESETS.find((x) => x.id === "emerald-forest");
    if (p && matchesPresetModifiers(p)) return p;
  }
  if (name === "cyberpunk neon" || name === "cyberpunk glow") {
    const p = THEME_PRESETS.find((x) => x.id === "cyberpunk-neon");
    if (p && matchesPresetModifiers(p)) return p;
  }
  const byName = THEME_PRESETS.find(
    (p) => p.name.toLowerCase() === name && matchesPresetModifiers(p)
  );
  if (byName) return byName;

  // 2. Exact match against THEME_PRESETS
  for (const preset of THEME_PRESETS) {
    if (
      preset.bgValue.toLowerCase() === bg &&
      preset.btnColor.toLowerCase() === btn &&
      matchesPresetModifiers(preset)
    ) {
      return preset;
    }
  }

  // 3. Known legacy color equivalencies
  if (
    pattern === "MINIMAL" &&
    cStyle === "DEFAULT" &&
    particle === "NONE" &&
    titleFx === "STATIC" &&
    hStyle === "COMPACT" &&
    sStyle === "DEFAULT"
  ) {
    if (bg === "#09090b" && (btn === "#27272a" || btn === "#18181b")) {
      return THEME_PRESETS.find((p) => p.id === "obsidian-carbon");
    }
    if ((bg === "#f4f4f5" || bg === "#fafafa" || bg === "#f8fafc") && (btn === "#ffffff" || btn === "#18181b")) {
      return THEME_PRESETS.find((p) => p.id === "minimalist-paper");
    }
  }

  return undefined;
}

export default function StudioAppearancePage() {
  const router = useRouter();
  const [profileId, setProfileId] = useState<string>("");
  const [username, setUsername] = useState<string>("");
  const [initialUsername, setInitialUsername] = useState<string>("");
  const [checkingUsername, setCheckingUsername] = useState<boolean>(false);
  const [usernameStatus, setUsernameStatus] = useState<{ available: boolean; reason?: string } | null>(null);

  const [avatarUrl, setAvatarUrl] = useState<string>(
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80"
  );
  const [showAvatarPicker, setShowAvatarPicker] = useState<boolean>(false);
  const [customAvatarInput, setCustomAvatarInput] = useState<string>("");

  const [selectedThemeId, setSelectedThemeId] = useState<string>("obsidian-carbon");
  const [bgType, setBgType] = useState<"SOLID" | "GRADIENT" | "IMAGE">("SOLID");
  const [bgValue, setBgValue] = useState<string>("#09090b");
  const [bgPattern, setBgPattern] = useState<BgPattern>("MINIMAL");
  const [bgScrimOpacity, setBgScrimOpacity] = useState<number>(62);
  const [bgBlur, setBgBlur] = useState<number>(0);
  const [cardStyle, setCardStyle] = useState<CardSurfaceStyle>("DEFAULT");
  const [heroArtwork, setHeroArtwork] = useState<HeroArtworkId>("none");
  const [accentColor, setAccentColor] = useState<string>("#10b981");
  const [particleEffect, setParticleEffect] = useState<ParticleEffect>("NONE");
  const [titleEffect, setTitleEffect] = useState<TitleEffect>("STATIC");
  const [heroStyle, setHeroStyle] = useState<HeroStyle>("COMPACT");
  const [heroBannerUrl, setHeroBannerUrl] = useState<string>("");
  const [socialStyle, setSocialStyle] = useState<SocialChipsStyle>("DEFAULT");
  const [scrollAutoActivate, setScrollAutoActivate] = useState<boolean>(false);
  const [stickyMobileBar, setStickyMobileBar] = useState<boolean>(false);
  const [layoutMode, setLayoutMode] = useState<ProfileLayoutMode>("CLASSIC");
  const [enablePublicFilters, setEnablePublicFilters] = useState<boolean>(false);
  const [proWidgets, setProWidgets] = useState<ProWidgetsConfig>(
    DEFAULT_PRO_WIDGETS_CONFIG
  );
  const [isProOrHigher, setIsProOrHigher] = useState<boolean>(false);
  const [btnRadius, setBtnRadius] = useState<number>(9999);
  const [btnStyle, setBtnStyle] = useState<ButtonSurfaceStyle>("FILLED");
  const [btnColor, setBtnColor] = useState<string>("#18181b");
  const [btnTextColor, setBtnTextColor] = useState<string>("#fafafa");
  const [textColor, setTextColor] = useState<string>("#fafafa");
  const [fontFamily, setFontFamily] = useState<string>("Geist");
  const [titleWeight, setTitleWeight] = useState<"font-normal" | "font-medium" | "font-semibold" | "font-bold">("font-semibold");
  const [displayName, setDisplayName] = useState<string>("");
  const [bio, setBio] = useState<string>("");
  const [saved, setSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [studioLinks, setStudioLinks] = useState<StudioLinkItem[]>([]);
  const [socialLinks, setSocialLinks] = useState<SocialLinkItem[]>([]);
  const [mobileTab, setMobileTab] = useState<"editor" | "preview">("editor");

  const cleanHandle = username.replace(/^@/, "").toLowerCase().trim();
  const isCheckingHandle =
    Boolean(cleanHandle) && cleanHandle !== initialUsername && cleanHandle.length >= 3;
  const effectiveUsernameStatus = isCheckingHandle ? usernameStatus : null;
  const effectiveCheckingUsername = isCheckingHandle && checkingUsername;

  // Debounced real-time username availability check
  useEffect(() => {
    const clean = username.replace(/^@/, "").toLowerCase().trim();
    if (!clean || clean === initialUsername || clean.length < 3) {
      return;
    }

    let active = true;
    const timer = setTimeout(async () => {
      if (active) setCheckingUsername(true);
      try {
        const res = await apiCheckUsername(clean);
        if (active) setUsernameStatus(res);
      } catch {
        if (active) setUsernameStatus(null);
      } finally {
        if (active) setCheckingUsername(false);
      }
    }, 280);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [username, initialUsername]);

  // Load from database on mount with graceful local fallback
  useEffect(() => {
    let isMounted = true;
    const loadData = async () => {
      let targetUsername = "";
      let targetProfileId = "";

      // Check if an active workspace is selected in localStorage
      let workspaceIsPro = false;
      const activeWs = localStorage.getItem("onelink_active_workspace");
      if (activeWs) {
        try {
          const parsedWs = JSON.parse(activeWs);
          if (parsedWs.ownerUsername) {
            targetUsername = parsedWs.ownerUsername;
          }
          if (parsedWs.ownerProfileId) {
            targetProfileId = parsedWs.ownerProfileId;
          }
          if (parsedWs.ownerPlan === "PRO" || parsedWs.ownerPlan === "ENTERPRISE") {
            workspaceIsPro = true;
          }
        } catch {
          // Ignore
        }
      }

      try {
        const [userSession, subscription] = await Promise.all([
          fetchCurrentUser().catch(() => null),
          fetchMySubscription().catch(() => null),
        ]);

        if (!targetUsername && userSession?.profile?.username) {
          targetUsername = userSession.profile.username;
          targetProfileId = userSession.profile.id || "";
        }

        const userEmail = userSession?.email?.toLowerCase() || "";
        const isFounder = [
          "cris@onelink.bio",
          "crisarando10@gmail.com",
          "crisarandosyse@gmail.com",
        ].includes(userEmail);
        const isPrivRole =
          userSession?.role === "OWNER" || userSession?.role === "SUPER_ADMIN";
        const subPlanCode = subscription?.plan?.code;
        const hasProFeature = Boolean(
          subscription?.plan?.features?.customThemes ||
            subPlanCode === "PRO" ||
            subPlanCode === "ENTERPRISE"
        );
        if (isMounted) {
          setIsProOrHigher(workspaceIsPro || isFounder || isPrivRole || hasProFeature);
        }
      } catch {
        if (isMounted && workspaceIsPro) {
          setIsProOrHigher(true);
        }
      }

      if (!targetUsername) {
        if (isMounted) {
          router.push("/login");
        }
        return;
      }

      if (targetProfileId && isMounted) {
        setProfileId(targetProfileId);
      }
      if (targetUsername && isMounted) {
        setUsername(targetUsername);
        setInitialUsername(targetUsername);
      }

      try {
        const p =
          (!activeWs ? await fetchMyProfile() : null) ||
          (await fetchProfile(targetUsername));

        if (p && isMounted) {
          if (p.id) {
            setProfileId(p.id);
            if (Array.isArray(p.socialLinks) && isMounted) {
              setSocialLinks(p.socialLinks);
            } else {
              fetchSocialLinks(p.id)
                .then((sl) => {
                  if (isMounted) setSocialLinks(sl);
                })
                .catch(() => {});
            }
            try {
              const linksRes = await fetchProfileLinks(p.id);
              if (Array.isArray(linksRes) && isMounted) {
                setStudioLinks(
                  linksRes.map((l: Record<string, unknown>, idx: number) => ({
                    id: String(l.id || ""),
                    title: String(l.title || ""),
                    url: String(l.url || "#"),
                    content: (l.content as string) || undefined,
                    type: (l.type as StudioLinkItem["type"]) || "LINK",
                    thumbnailUrl: (l.thumbnailUrl as string) || undefined,
                    badge: (l.badge as string) || undefined,
                    isFeatured: Boolean(l.isFeatured),
                    isActive: l.isActive !== false,
                    clicks: Number(l.clickCount || 0),
                    position: typeof l.position === "number" ? l.position : idx,
                    category: (l.category as string) || null,
                    colSpan: l.colSpan === 2 ? 2 : 1,
                    hubSlug: (l.hubSlug as string) || null,
                    startsAt: (l.startsAt as string) || undefined,
                    expiresAt: (l.expiresAt as string) || undefined,
                    isPasswordProtected: Boolean(l.isPasswordProtected),
                    isAgeRestricted: Boolean(l.isAgeRestricted),
                  }))
                );
              }
            } catch (err) {
              console.warn("Could not load links for preview:", err);
            }
          } else if (targetProfileId) {
            setProfileId(targetProfileId);
          }

          if (p.username) {
            setUsername(p.username);
            setInitialUsername(p.username);
          }
          if (p.avatarUrl) setAvatarUrl(p.avatarUrl);
          if (p.title) setDisplayName(p.title);
          if (p.bio) setBio(p.bio);

          const activeThemeData = p.customTheme || p.theme;
          if (activeThemeData) {
            const loadedPattern =
              ((activeThemeData.bgPattern as BgPattern) || "MINIMAL");
            const loadedCardStyle =
              ((activeThemeData.cardStyle as CardSurfaceStyle) || "DEFAULT");
            setBgType(
              activeThemeData.bgType === "GRADIENT" || activeThemeData.bgType === "IMAGE"
                ? activeThemeData.bgType
                : "SOLID"
            );
            setBgValue(activeThemeData.bgValue || "#09090b");
            setBgPattern(loadedPattern);
            setBgScrimOpacity(
              typeof activeThemeData.bgScrimOpacity === "number"
                ? activeThemeData.bgScrimOpacity
                : 62
            );
            setBgBlur(
              typeof activeThemeData.bgBlur === "number" ? activeThemeData.bgBlur : 0
            );
            setCardStyle(loadedCardStyle);
            setHeroArtwork(
              (activeThemeData.heroArtwork as HeroArtworkId) || "none"
            );
            setAccentColor(
              normalizeHex6(activeThemeData.accentColor || activeThemeData.btnColor)
            );
            setParticleEffect(
              (activeThemeData.particleEffect as ParticleEffect) || "NONE"
            );
            setTitleEffect(
              (activeThemeData.titleEffect as TitleEffect) || "STATIC"
            );
            setHeroStyle(
              (activeThemeData.heroStyle as HeroStyle) || "COMPACT"
            );
            setHeroBannerUrl(activeThemeData.heroBannerUrl || "");
            setSocialStyle(
              (activeThemeData.socialStyle as SocialChipsStyle) || "DEFAULT"
            );
            setScrollAutoActivate(Boolean(activeThemeData.scrollAutoActivate));
            setStickyMobileBar(Boolean(activeThemeData.stickyMobileBar));
            setLayoutMode(
              ((activeThemeData.layoutMode as ProfileLayoutMode) || "CLASSIC")
            );
            setEnablePublicFilters(Boolean(activeThemeData.enablePublicFilters));
            setProWidgets(sanitizeProWidgetsConfig(activeThemeData.proWidgets));
            setBtnRadius(typeof activeThemeData.btnRadius === "number" ? activeThemeData.btnRadius : 9999);
            setBtnStyle((activeThemeData.btnStyle || "FILLED") as ButtonSurfaceStyle);
            setBtnColor(activeThemeData.btnColor || "#18181b");
            setBtnTextColor(activeThemeData.btnTextColor || "#fafafa");
            setTextColor(activeThemeData.textColor || "#fafafa");
            setFontFamily(activeThemeData.fontFamily || "Geist");

            const matchingPreset = findMatchingPreset(activeThemeData);
            if (matchingPreset) {
              setSelectedThemeId(matchingPreset.id);
              setIsCustomMode(false);
            } else {
              setSelectedThemeId("custom");
              setIsCustomMode(true);
            }
            return;
          }
        }
      } catch (err) {
        console.warn("Could not fetch profile from server:", err);
      }

      // Scoped offline fallback strictly for targetUsername
      try {
        const workspaceKey = targetUsername ? `onelink_studio_appearance_${targetUsername}` : null;
        if (workspaceKey) {
          const stored = localStorage.getItem(workspaceKey);
          if (stored && isMounted) {
            const p = JSON.parse(stored);
            if (p.isCustomMode === true || p.selectedThemeId === "custom") {
              setIsCustomMode(true);
              setSelectedThemeId("custom");
            } else if (p.selectedThemeId) {
              setSelectedThemeId(p.selectedThemeId);
              setIsCustomMode(false);
            }
            if (p.bgType) setBgType(p.bgType);
            if (p.bgValue) setBgValue(p.bgValue);
            if (p.bgPattern) setBgPattern(p.bgPattern);
            if (typeof p.bgScrimOpacity === "number") setBgScrimOpacity(p.bgScrimOpacity);
            if (typeof p.bgBlur === "number") setBgBlur(p.bgBlur);
            if (p.cardStyle) setCardStyle(p.cardStyle);
            if (p.heroArtwork) setHeroArtwork(p.heroArtwork);
            if (p.accentColor) setAccentColor(normalizeHex6(p.accentColor));
            if (p.particleEffect) setParticleEffect(p.particleEffect);
            if (p.titleEffect) setTitleEffect(p.titleEffect);
            if (p.heroStyle) setHeroStyle(p.heroStyle);
            if (typeof p.heroBannerUrl === "string") setHeroBannerUrl(p.heroBannerUrl);
            if (p.socialStyle) setSocialStyle(p.socialStyle);
            if (typeof p.scrollAutoActivate === "boolean") setScrollAutoActivate(p.scrollAutoActivate);
            if (typeof p.stickyMobileBar === "boolean") setStickyMobileBar(p.stickyMobileBar);
            if (p.layoutMode) setLayoutMode(p.layoutMode);
            if (typeof p.enablePublicFilters === "boolean") setEnablePublicFilters(p.enablePublicFilters);
            if (p.proWidgets) setProWidgets(sanitizeProWidgetsConfig(p.proWidgets));
            if (typeof p.btnRadius === "number") setBtnRadius(p.btnRadius);
            if (p.btnStyle) setBtnStyle(p.btnStyle);
            if (p.btnColor) setBtnColor(p.btnColor);
            if (p.btnTextColor) setBtnTextColor(p.btnTextColor);
            if (p.textColor) setTextColor(p.textColor);
            if (p.fontFamily) setFontFamily(p.fontFamily);
            if (p.titleWeight) setTitleWeight(p.titleWeight);
            if (p.displayName) setDisplayName(p.displayName);
            if (p.bio) setBio(p.bio);
            if (p.avatarUrl) setAvatarUrl(p.avatarUrl);
            if (p.username) setUsername(p.username);
          }
        }
      } catch {
        // Ignore
      }
    };

    const timer = setTimeout(loadData, 0);

    const handleWorkspaceChanged = () => {
      loadData();
    };
    window.addEventListener("workspace_changed", handleWorkspaceChanged);

    return () => {
      isMounted = false;
      clearTimeout(timer);
      window.removeEventListener("workspace_changed", handleWorkspaceChanged);
    };
  }, [router]);

  const handleSelectPreset = (preset: ThemePreset) => {
    const nextPattern = preset.bgPattern ?? "MINIMAL";
    const nextCardStyle = preset.cardStyle ?? "DEFAULT";
    const nextAccent = normalizeHex6(preset.accentColor || preset.btnColor);
    const nextParticle = preset.particleEffect ?? "NONE";
    const nextTitleFx = preset.titleEffect ?? "STATIC";
    const nextHeroStyle = preset.heroStyle ?? "COMPACT";
    const nextHeroBanner = preset.heroBannerUrl ?? "";
    const nextSocialStyle = preset.socialStyle ?? "DEFAULT";
    const nextScrollActivate = Boolean(preset.scrollAutoActivate);
    const nextStickyBar = Boolean(preset.stickyMobileBar);

    setSelectedThemeId(preset.id);
    setIsCustomMode(false);
    setBgType(preset.bgType);
    setBgValue(preset.bgValue);
    setBgPattern(nextPattern);
    setCardStyle(nextCardStyle);
    setAccentColor(nextAccent);
    setParticleEffect(nextParticle);
    setTitleEffect(nextTitleFx);
    setHeroStyle(nextHeroStyle);
    setHeroBannerUrl(nextHeroBanner);
    setSocialStyle(nextSocialStyle);
    setScrollAutoActivate(nextScrollActivate);
    setStickyMobileBar(nextStickyBar);
    setHeroArtwork("none");
    if (preset.bgType !== "IMAGE") {
      setBgBlur(0);
    }
    setBtnRadius(preset.btnRadius);
    setBtnStyle(preset.btnStyle);
    setBtnColor(preset.btnColor);
    setBtnTextColor(preset.btnTextColor);
    setTextColor(preset.textColor);
    setFontFamily(preset.fontFamily);

    if (username) {
      try {
        localStorage.setItem(
          `onelink_studio_appearance_${username}`,
          JSON.stringify({
            selectedThemeId: preset.id,
            isCustomMode: false,
            bgType: preset.bgType,
            bgValue: preset.bgValue,
            bgPattern: nextPattern,
            bgScrimOpacity,
            bgBlur: preset.bgType === "IMAGE" ? bgBlur : 0,
            cardStyle: nextCardStyle,
            heroArtwork: "none",
            accentColor: nextAccent,
            particleEffect: nextParticle,
            titleEffect: nextTitleFx,
            heroStyle: nextHeroStyle,
            heroBannerUrl: nextHeroBanner,
            socialStyle: nextSocialStyle,
            scrollAutoActivate: nextScrollActivate,
            stickyMobileBar: nextStickyBar,
            proWidgets,
            btnRadius: preset.btnRadius,
            btnStyle: preset.btnStyle,
            btnColor: preset.btnColor,
            btnTextColor: preset.btnTextColor,
            textColor: preset.textColor,
            fontFamily: preset.fontFamily,
          })
        );
      } catch {
        // Ignore
      }
    }
  };

  const handleBtnColorChange = (newColor: string) => {
    setBtnColor(newColor);
    const currentPreset = THEME_PRESETS.find((p) => p.id === selectedThemeId);
    if (!currentPreset || currentPreset.btnColor.toLowerCase() !== newColor.toLowerCase()) {
      setIsCustomMode(true);
      setSelectedThemeId("custom");
    }
  };

  const handleCustomBgChange = (newBg: string, type: "SOLID" | "GRADIENT" | "IMAGE") => {
    setBgType(type);
    setBgValue(newBg);
    setIsCustomMode(true);
    setSelectedThemeId("custom");
  };

  const handleSave = async () => {
    setIsSaving(true);
    setSaveError(null);
    const cleanUser = username.replace(/^@/, "").toLowerCase().trim();

    const safeAccent = normalizeHex6(accentColor);
    const safeBannerUrl = heroBannerUrl.trim() ? heroBannerUrl.trim() : null;
    const appearanceData = {
      selectedThemeId: isCustomMode ? "custom" : selectedThemeId,
      bgType,
      bgValue,
      bgPattern,
      bgScrimOpacity,
      bgBlur,
      cardStyle,
      heroArtwork,
      accentColor: safeAccent,
      particleEffect,
      titleEffect,
      heroStyle,
      heroBannerUrl: safeBannerUrl || "",
      socialStyle,
      scrollAutoActivate,
      stickyMobileBar,
      layoutMode,
      enablePublicFilters,
      proWidgets,
      btnRadius,
      btnStyle,
      btnColor,
      btnTextColor,
      textColor,
      fontFamily,
      titleWeight,
      displayName,
      bio,
      username: cleanUser,
      avatarUrl,
      isCustomMode,
    };

    try {
      const workspaceKey = cleanUser ? `onelink_studio_appearance_${cleanUser}` : "onelink_studio_appearance";
      localStorage.setItem(workspaceKey, JSON.stringify(appearanceData));
      localStorage.removeItem("onelink_studio_appearance");
    } catch {
      // Ignore
    }

    let activeProfileId = profileId;
    if (!activeProfileId) {
      try {
        const userSession = await fetchCurrentUser();
        if (userSession?.profile?.id) {
          activeProfileId = userSession.profile.id;
          setProfileId(activeProfileId);
        }
      } catch {
        // Ignore
      }
    }

    if (!activeProfileId) {
      setSaveError("Profile ID not found. Please reload or log in again.");
      setIsSaving(false);
      return;
    }

    try {
      await apiUpdateProfile(activeProfileId, {
        username: cleanUser,
        title: displayName,
        bio,
        avatarUrl,
      });

      await apiSaveCustomTheme(activeProfileId, {
        bgType,
        bgValue,
        bgPattern,
        bgScrimOpacity,
        bgBlur,
        cardStyle,
        heroArtwork: heroArtwork === "none" ? null : heroArtwork,
        accentColor: safeAccent,
        particleEffect,
        titleEffect,
        heroStyle,
        heroBannerUrl: safeBannerUrl,
        socialStyle,
        scrollAutoActivate,
        stickyMobileBar,
        layoutMode,
        enablePublicFilters,
        proWidgets: hasActiveProWidgets(proWidgets) ? proWidgets : null,
        btnStyle,
        btnColor,
        btnTextColor,
        textColor,
        btnRadius,
        fontFamily,
      });
      setInitialUsername(cleanUser);
      setSaved(true);
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("profile_updated", {
            detail: {
              avatarUrl,
              username: cleanUser,
              title: displayName,
              bio,
            },
          })
        );
      }
      setTimeout(() => setSaved(false), 2400);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update profile";
      setSaveError(msg);
      setTimeout(() => setSaveError(null), 4500);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <main className="flex-1 w-full max-w-400 mx-auto flex flex-col lg:flex-row h-full min-h-0 overflow-hidden relative">
      {/* MOBILE SEGMENT CONTROLLER (< lg) */}
      <div className="lg:hidden flex items-center justify-center p-2.5 border-b border-white/5 bg-[#0e0e10]/90 backdrop-blur-md sticky top-0 z-30 shrink-0">
        <div className="flex rounded-xl bg-zinc-900 p-1 border border-white/10 w-full max-w-xs shadow-inner">
          <button
            type="button"
            onClick={() => setMobileTab("editor")}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              mobileTab === "editor"
                ? "bg-white text-zinc-950 shadow-sm"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Editor</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("preview")}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              mobileTab === "preview"
                ? "bg-white text-zinc-950 shadow-sm"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Live Preview</span>
          </button>
        </div>
      </div>

      {/* LEFT 60% CUSTOMIZATION PANEL */}
      <section
        className={`${
          mobileTab === "editor" ? "flex" : "hidden"
        } lg:flex w-full lg:w-[60%] flex-col p-3.5 sm:p-8 lg:p-10 pb-24 sm:pb-8 h-full overflow-y-auto space-y-5 sm:space-y-8 custom-scrollbar`}
      >
        {/* Header with Inline Save Button */}
        <div className="flex items-center justify-between gap-3 pb-3.5 sm:pb-6 border-b border-white/5">
          <div>
            <h1 className="text-xl sm:text-3xl font-bold tracking-tight text-white">
              <span className="sm:hidden">Appearance</span>
              <span className="hidden sm:inline">Appearance &amp; Branding</span>
            </h1>
            <p className="hidden sm:block text-xs sm:text-sm text-zinc-400 mt-1">
              Customize your profile theme, vanity handle, avatar, and typography
            </p>
          </div>

          <button
            onClick={handleSave}
            disabled={isSaving}
            className="inline-flex items-center space-x-1.5 bg-white text-zinc-950 hover:bg-zinc-200 disabled:opacity-75 rounded-full px-3.5 py-1.5 sm:px-5 sm:py-2 text-xs sm:text-sm font-semibold transition-all active:scale-95 shadow-sm cursor-pointer shrink-0"
          >
            {isSaving ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-zinc-950 border-t-transparent rounded-full animate-spin" />
                <span>Saving...</span>
              </>
            ) : saved ? (
              <>
                <Check className="w-4 h-4 text-emerald-600 stroke-3" />
                <span>Saved!</span>
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span>Save</span>
                <span className="hidden sm:inline">Changes</span>
              </>
            )}
          </button>
        </div>

        {saveError && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2 animate-in fade-in">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{saveError}</span>
          </div>
        )}

        {/* COMPACT SECTION JUMP BAR */}
        <nav
          aria-label="Appearance sections"
          className="sticky -top-3.5 sm:-top-8 lg:-top-10 z-20 -mx-1 px-1.5 py-2 bg-[#09090b]/85 backdrop-blur-md border-b border-white/5 flex items-center gap-1.5 overflow-x-auto custom-scrollbar"
        >
          {SECTION_JUMPS.map((jump) => (
            <button
              key={jump.id}
              type="button"
              onClick={() =>
                document
                  .getElementById(jump.id)
                  ?.scrollIntoView({ behavior: "smooth", block: "start" })
              }
              className="px-3 py-1 rounded-full text-xs font-medium bg-zinc-900 border border-white/10 text-zinc-300 hover:text-white hover:border-white/25 transition-all cursor-pointer shrink-0"
            >
              {jump.label}
            </button>
          ))}
        </nav>

        {/* SECTION 1: PROFILE IDENTITY */}
        <section
          id="section-profile"
          className="space-y-4 bg-zinc-900/60 rounded-2xl p-6 border border-white/5 select-none scroll-mt-24"
        >
          <div className="flex items-center justify-between border-b border-white/5 pb-3.5">
            <div className="flex items-center space-x-2">
              <User className="w-4 h-4 text-white" />
              <h2 className="text-base font-semibold text-white tracking-tight">
                Profile Identity
              </h2>
            </div>
            <span className="text-[11px] font-mono uppercase text-zinc-400">
              BIO, HANDLE &amp; AVATAR
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-5 items-start">
            {/* Avatar Pill & Picker Trigger */}
            <div className="flex flex-col items-center space-y-2 shrink-0">
              <div className="relative group cursor-pointer" onClick={() => setShowAvatarPicker(!showAvatarPicker)}>
                <div className="w-20 h-20 rounded-full p-0.5 ring-2 ring-white/20 hover:ring-white/50 bg-zinc-900 overflow-hidden transition-all shadow-md">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={avatarUrl?.trim() || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80"}
                    alt="Avatar"
                    className="w-full h-full object-cover rounded-full"
                  />
                </div>
                <div className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white text-[10px] font-mono font-medium">
                  Change
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAvatarPicker(!showAvatarPicker)}
                className="text-[11px] font-mono text-zinc-400 hover:text-white underline cursor-pointer"
              >
                {showAvatarPicker ? "Close Picker" : "Change Avatar"}
              </button>
            </div>

            {/* Inputs */}
            <div className="flex-1 w-full space-y-3.5">
              {/* Vanity Handle with Live Availability Status */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-mono uppercase text-zinc-400">
                    Vanity Handle (your link)
                  </label>
                  {effectiveCheckingUsername && (
                    <span className="text-[10px] font-mono text-zinc-400 flex items-center gap-1">
                      <Loader2 className="w-2.5 h-2.5 animate-spin" />
                      Checking...
                    </span>
                  )}
                  {!effectiveCheckingUsername && effectiveUsernameStatus && (
                    <span
                      className={`text-[10px] font-mono flex items-center gap-1 ${
                        effectiveUsernameStatus.available ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      {effectiveUsernameStatus.available ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" />
                          Available
                        </>
                      ) : (
                        <>
                          <AlertCircle className="w-3 h-3" />
                          {effectiveUsernameStatus.reason || "Taken"}
                        </>
                      )}
                    </span>
                  )}
                </div>
                <div className={`flex items-center rounded-xl bg-zinc-900 border px-3 py-2 text-xs sm:text-sm transition-all ${
                  effectiveUsernameStatus && !effectiveUsernameStatus.available
                    ? "border-rose-500/50 focus-within:border-rose-500"
                    : effectiveUsernameStatus?.available
                      ? "border-emerald-500/50 focus-within:border-emerald-500"
                      : "border-white/10 focus-within:border-zinc-400"
                }`}>
                  <span className="text-zinc-500 font-mono">onelink.bio/</span>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""))}
                    placeholder="yourhandle"
                    className="w-full bg-transparent text-white font-mono pl-0.5 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-zinc-400 mb-1">
                  Display Name
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-white/10 text-white text-sm focus:outline-none focus:border-zinc-400"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-zinc-400 mb-1">
                  Bio / Statement
                </label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={2}
                  className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-white/10 text-white text-xs sm:text-sm focus:outline-none focus:border-zinc-400"
                />
              </div>
            </div>
          </div>

          {/* Avatar Presets & Custom URL Popover */}
          {showAvatarPicker && (
            <div className="mt-4 p-4 rounded-xl bg-zinc-950/80 border border-white/10 space-y-3.5 animate-in fade-in duration-150">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-zinc-300 font-semibold uppercase">
                  Choose Creator Avatar
                </span>
                <button
                  onClick={() => setShowAvatarPicker(false)}
                  className="text-zinc-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Grid of Presets */}
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                {PRESET_AVATARS.map((av) => (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => {
                      setAvatarUrl(av.url);
                      setShowAvatarPicker(false);
                    }}
                    className={`relative p-1 rounded-xl border flex flex-col items-center gap-1 transition-all group ${
                      avatarUrl === av.url
                        ? "border-emerald-500 bg-emerald-500/10 shadow-sm"
                        : "border-white/10 bg-zinc-900 hover:border-zinc-500"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={av.url}
                      alt={av.label}
                      className="w-12 h-12 rounded-lg object-cover"
                    />
                    <span className="text-[10px] text-zinc-400 font-mono truncate w-full text-center">
                      {av.label}
                    </span>
                  </button>
                ))}
              </div>

              {/* Custom Image URL Input */}
              <div className="pt-2 border-t border-white/5 flex gap-2">
                <input
                  type="url"
                  placeholder="Or paste any custom image URL (https://...)"
                  value={customAvatarInput}
                  onChange={(e) => setCustomAvatarInput(e.target.value)}
                  className="flex-1 px-3 py-1.5 rounded-lg bg-zinc-900 border border-white/10 text-xs text-white focus:outline-none focus:border-zinc-400 font-mono"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (customAvatarInput.trim()) {
                      setAvatarUrl(customAvatarInput.trim());
                      setCustomAvatarInput("");
                      setShowAvatarPicker(false);
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg bg-white text-zinc-950 text-xs font-semibold hover:bg-zinc-200 transition-all cursor-pointer shrink-0"
                >
                  Apply
                </button>
              </div>
            </div>
          )}
        </section>

        {/* SECTION 2: CURATED THEMES */}
        <section
          id="section-themes"
          className="space-y-4 bg-zinc-900/60 rounded-2xl p-6 border border-white/5 select-none scroll-mt-24"
        >
          <div className="flex items-center justify-between border-b border-white/5 pb-3.5">
            <div className="flex items-center space-x-2">
              <Palette className="w-4 h-4 text-white" />
              <h2 className="text-base font-semibold text-white tracking-tight">
                Curated Themes
              </h2>
            </div>
            <span className="text-[11px] font-mono uppercase text-zinc-400">
              {THEME_PRESETS.length} PRESETS + CUSTOM
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 pt-1">
            {THEME_PRESETS.map((preset) => (
              <ThemePresetCard
                key={preset.id}
                preset={preset}
                isSelected={!isCustomMode && selectedThemeId === preset.id}
                onSelect={handleSelectPreset}
              />
            ))}

            {/* Custom Theme Card (+ Create Custom) */}
            <button
              type="button"
              onClick={() => {
                setIsCustomMode(true);
                setSelectedThemeId("custom");
              }}
              className={`tactile-card relative p-3.5 rounded-xl border flex flex-col items-center justify-center h-36 cursor-pointer text-center gap-2 group transition-all select-none ${
                isCustomMode
                  ? "bg-zinc-800 ring-2 ring-white border-white text-white"
                  : "bg-zinc-900/80 border-dashed border-zinc-700 hover:border-zinc-500 text-zinc-400 hover:text-white"
              }`}
            >
              <div className="w-8 h-8 rounded-full bg-zinc-800 border border-white/10 flex items-center justify-center group-hover:scale-105 transition-all">
                <Sliders className="w-4 h-4 text-white" />
              </div>
              <span className="text-xs font-medium">Custom Preset</span>
              <span className="text-[10px] font-mono text-zinc-500">
                {isCustomMode ? "Active" : "Click to edit"}
              </span>
            </button>
          </div>

          {/* Custom Theme Editor Drawer when in custom mode */}
          {isCustomMode && (
            <div className="mt-4 p-4 rounded-xl bg-zinc-900 border border-white/10 space-y-4 animate-in fade-in">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-mono font-semibold text-white">
                  CUSTOM BACKGROUND STYLING
                </span>
                <div className="flex items-center space-x-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setBgType("SOLID");
                      if (!bgValue.startsWith("#")) setBgValue("#09090b");
                    }}
                    className={`px-2.5 py-1 rounded-full cursor-pointer transition-colors ${
                      bgType === "SOLID"
                        ? "bg-white text-black font-semibold"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    Solid Color
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBgType("GRADIENT");
                      if (!bgValue.includes("gradient")) {
                        setBgValue("linear-gradient(135deg, #18181b 0%, #09090b 100%)");
                      }
                    }}
                    className={`px-2.5 py-1 rounded-full cursor-pointer transition-colors ${
                      bgType === "GRADIENT"
                        ? "bg-white text-black font-semibold"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    Gradient
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBgType("IMAGE");
                      setTextColor("#fafafa");
                      if (!bgValue.startsWith("http")) {
                        setBgValue(WALLPAPER_PRESETS[0].url);
                      }
                    }}
                    className={`px-2.5 py-1 rounded-full cursor-pointer transition-colors ${
                      bgType === "IMAGE"
                        ? "bg-white text-black font-semibold"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    Image URL
                  </button>
                </div>
              </div>

              {bgType === "IMAGE" && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono text-zinc-400">
                      Zero-Storage Wallpapers (External URL + Auto Dark Scrim)
                    </span>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {WALLPAPER_PRESETS.map((wp) => (
                      <button
                        key={wp.id}
                        type="button"
                        onClick={() => {
                          setBgType("IMAGE");
                          setBgValue(wp.url);
                          setTextColor("#fafafa");
                        }}
                        className={`relative h-14 rounded-lg overflow-hidden border transition-all cursor-pointer group ${
                          bgValue === wp.url
                            ? "border-white ring-2 ring-white/40"
                            : "border-white/10 hover:border-zinc-500"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={wp.url}
                          alt={wp.label}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                        <span className="absolute inset-x-0 bottom-0 bg-black/70 px-1 py-0.5 text-[9px] font-mono text-white truncate">
                          {wp.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <label className="text-xs text-zinc-400 shrink-0">
                  {bgType === "IMAGE" ? "Wallpaper URL:" : "Background Value:"}
                </label>
                <input
                  type={bgType === "IMAGE" ? "url" : "text"}
                  value={bgValue}
                  placeholder={bgType === "IMAGE" ? "https://images.unsplash.com/..." : "#09090b"}
                  onChange={(e) => handleCustomBgChange(e.target.value, bgType)}
                  className="flex-1 min-w-44 px-3 py-1.5 rounded-lg bg-zinc-950 border border-white/10 text-xs font-mono text-white"
                />
                {bgType !== "IMAGE" && (
                  <input
                    type="color"
                    value={bgValue.startsWith("#") ? bgValue : "#09090b"}
                    onChange={(e) => {
                      handleCustomBgChange(e.target.value, "SOLID");
                    }}
                    className="w-8 h-8 rounded bg-transparent cursor-pointer border border-white/10"
                    title="Pick solid background color"
                  />
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-white/5">
                <span className="text-xs text-zinc-400">Page Heading &amp; Bio Text Color:</span>
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => setTextColor("#fafafa")}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-medium border cursor-pointer ${
                      textColor.toLowerCase() === "#fafafa" || textColor.toLowerCase() === "#ffffff"
                        ? "bg-white text-black border-white"
                        : "bg-zinc-950 text-zinc-300 border-white/10"
                    }`}
                  >
                    Light
                  </button>
                  <button
                    type="button"
                    onClick={() => setTextColor("#09090b")}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-medium border cursor-pointer ${
                      textColor.toLowerCase() === "#09090b" || textColor.toLowerCase() === "#0f172a"
                        ? "bg-white text-black border-white"
                        : "bg-zinc-950 text-zinc-300 border-white/10"
                    }`}
                  >
                    Dark
                  </button>
                  <input
                    type="color"
                    value={textColor.startsWith("#") ? textColor : "#fafafa"}
                    onChange={(e) => setTextColor(e.target.value)}
                    className="w-7 h-7 rounded bg-transparent cursor-pointer border border-white/10"
                    title="Custom Page Text Color"
                  />
                </div>
              </div>
            </div>
          )}
        </section>

        {/* SECTION 2.5: ATMOSPHERE, SUBSTRATES & HERO ARTWORK */}
        <section
          id="section-atmosphere"
          className="space-y-6 bg-zinc-900/60 rounded-2xl p-6 border border-white/5 select-none scroll-mt-24"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 pb-3.5">
            <div className="flex items-center space-x-2">
              <Layers className="w-4 h-4 text-white" />
              <h2 className="text-base font-semibold text-white tracking-tight">
                Atmosphere, Substrates &amp; Hero Artwork
              </h2>
            </div>
            <span className="text-[11px] font-mono uppercase text-zinc-400">
              {isProOrHigher ? "PRO STUDIO UNLOCKED" : "SUBSTRATES & SVG BANNER"}
            </span>
          </div>

          {/* Procedural Substrates */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-mono uppercase text-zinc-400">
                Procedural Background Substrate
              </label>
              <span className="text-[10px] font-mono text-zinc-500">
                Zero external assets · Pure CSS
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {SUBSTRATE_PATTERNS.map((pat) => {
                const isSelected = bgPattern === pat.id;
                const swatchLayers = getSubstrateBackgroundLayers({
                  bgType,
                  bgValue,
                  bgPattern: pat.id,
                  accentColor,
                  btnColor,
                });
                return (
                  <button
                    key={pat.id}
                    type="button"
                    onClick={() => setBgPattern(pat.id)}
                    className={`tactile-card relative overflow-hidden rounded-xl p-2.5 text-left transition-all cursor-pointer border flex flex-col justify-between h-24 ${
                      isSelected
                        ? "border-white ring-2 ring-white/40"
                        : "border-white/10 hover:border-zinc-500"
                    }`}
                    style={swatchLayers.containerStyle}
                  >
                    {swatchLayers.patternStyle && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 pointer-events-none"
                        style={swatchLayers.patternStyle}
                      />
                    )}
                    <div className="relative z-10 flex items-center justify-between">
                      {pat.isPro && !isProOrHigher ? (
                        <span className="px-1.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/30 text-amber-300 text-[9px] font-mono uppercase font-bold">
                          PRO
                        </span>
                      ) : (
                        <span />
                      )}
                      {isSelected && (
                        <span className="w-4 h-4 rounded-full bg-white text-zinc-950 flex items-center justify-center">
                          <Check className="w-2.5 h-2.5 stroke-3" />
                        </span>
                      )}
                    </div>
                    <div className="relative z-10 bg-black/55 backdrop-blur-xs rounded-lg px-2 py-1 border border-white/10">
                      <p className="text-[11px] font-semibold text-white truncate">
                        {pat.label}
                      </p>
                      <p className="text-[9px] text-zinc-400 truncate">
                        {pat.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Substrate Accent Color + Optional Wallpaper Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 border-t border-white/5">
            <div className="space-y-2 pt-2">
              <label className="text-xs font-mono uppercase text-zinc-400">
                Substrate &amp; Artwork Accent
              </label>
              <div className="flex items-center space-x-2">
                <div className="flex items-center space-x-1.5 flex-wrap gap-y-1.5">
                  {ACCENT_SWATCHES.map((swatch) => (
                    <button
                      key={swatch}
                      type="button"
                      onClick={() => setAccentColor(swatch)}
                      className={`w-6 h-6 rounded-full border transition-transform cursor-pointer ${
                        accentColor.toLowerCase() === swatch.toLowerCase()
                          ? "ring-2 ring-white scale-110 border-black"
                          : "border-white/15 hover:scale-105"
                      }`}
                      style={{ backgroundColor: swatch }}
                      title={swatch}
                    />
                  ))}
                </div>
                <input
                  type="color"
                  value={normalizeHex6(accentColor)}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="w-7 h-7 rounded-lg bg-transparent cursor-pointer border border-white/10"
                  title="Custom Accent Color"
                />
                <span className="text-[11px] font-mono text-zinc-400">
                  {normalizeHex6(accentColor)}
                </span>
              </div>
            </div>

            {bgType === "IMAGE" && (
              <div className="space-y-3 pt-2">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="uppercase text-zinc-400">Wallpaper Scrim</span>
                    <span className="text-white">{bgScrimOpacity}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={95}
                    value={bgScrimOpacity}
                    onChange={(e) => setBgScrimOpacity(Number(e.target.value))}
                    className="w-full accent-white cursor-pointer"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="uppercase text-zinc-400">Backdrop Blur</span>
                    <span className="text-white">{bgBlur}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={24}
                    value={bgBlur}
                    onChange={(e) => setBgBlur(Number(e.target.value))}
                    className="w-full accent-white cursor-pointer"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Reactive SVG Hero Artwork */}
          <div className="space-y-2.5 pt-2 border-t border-white/5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-mono uppercase text-zinc-400 flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-zinc-400" />
                <span>Reactive Header Vector Banner</span>
              </label>
              <span className="text-[10px] font-mono text-zinc-500">
                Adapts live to theme accent &amp; surface
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {HERO_ARTWORK_OPTIONS.map((opt) => {
                const isSelected = heroArtwork === opt.id;
                const isLightSurface =
                  bgType !== "IMAGE" && isLightColor(bgValue);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setHeroArtwork(opt.id)}
                    className={`tactile-card rounded-xl p-2.5 border text-left transition-all cursor-pointer flex flex-col gap-2 ${
                      isSelected
                        ? "bg-zinc-800/90 border-white ring-2 ring-white/40"
                        : "bg-zinc-950/60 border-white/10 hover:border-zinc-500"
                    }`}
                  >
                    {opt.id === "none" ? (
                      <div className="w-full h-11 rounded-lg border border-dashed border-white/15 bg-zinc-900/70 flex items-center justify-center text-[10px] font-mono text-zinc-500">
                        Clean Avatar Only
                      </div>
                    ) : (
                      <HeroArtworkBanner
                        compact
                        uid={`thumb-${opt.id}`}
                        artworkId={opt.id}
                        accentColor={accentColor}
                        secondaryColor={textColor}
                        isLight={isLightSurface}
                        className="w-full h-11 rounded-lg border border-white/10"
                      />
                    )}
                    <div className="flex items-center justify-between gap-1">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-white truncate">
                          {opt.label}
                        </p>
                        <p className="text-[10px] text-zinc-500 truncate">
                          {opt.category}
                        </p>
                      </div>
                      {opt.id !== "none" && !isProOrHigher && (
                        <span className="px-1.5 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/30 text-amber-300 text-[9px] font-mono uppercase font-bold shrink-0">
                          PRO
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 2.75: KINETIC SLASH & MODULAR FX LAB */}
        <section
          id="section-kinetic"
          className="space-y-6 bg-zinc-900/60 rounded-2xl p-6 border border-white/5 select-none scroll-mt-24"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 pb-3.5">
            <div className="flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-white" />
              <h2 className="text-base font-semibold text-white tracking-tight">
                Kinetic Slash &amp; Modular FX Lab
              </h2>
            </div>
            <span className="text-[11px] font-mono uppercase text-zinc-400">
              {isProOrHigher ? "PRO FX UNLOCKED" : "MIXABLE FX MODULES · PRO"}
            </span>
          </div>

          {/* 1-Click Starter Recipes */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-mono uppercase text-zinc-400">
                1-Click Starter Recipes
              </label>
              <span className="text-[10px] font-mono text-zinc-500">
                Populates controls · Customize any color or module freely
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {KINETIC_STARTER_PRESETS.map((preset) => {
                const isSelected = !isCustomMode && selectedThemeId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={`tactile-card rounded-xl p-3 border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                      isSelected
                        ? "bg-zinc-800 border-white ring-2 ring-white/40"
                        : "bg-zinc-950/60 border-white/10 hover:border-zinc-500"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-4 h-4 rounded-full border border-white/25 shrink-0"
                        style={{ backgroundColor: preset.accentColor || "#10b981" }}
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">
                          {preset.name}
                        </p>
                        <p className="text-[10px] text-zinc-500 truncate">
                          Fill FX + Accent
                        </p>
                      </div>
                    </div>
                    {!isProOrHigher && (
                      <span className="px-1.5 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/30 text-amber-300 text-[9px] font-mono uppercase font-bold shrink-0">
                        PRO
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Particles & Title Effect */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/5">
            <div className="space-y-2">
              <label className="text-xs font-mono uppercase text-zinc-400">
                Ambient Particles Canvas
              </label>
              <div className="flex flex-wrap gap-1.5">
                {PARTICLE_OPTIONS.map((opt) => {
                  const active = particleEffect === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setParticleEffect(opt.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 border transition-all cursor-pointer ${
                        active
                          ? "bg-white text-zinc-950 border-white font-semibold"
                          : "bg-zinc-950/70 border-white/10 text-zinc-300 hover:border-zinc-500"
                      }`}
                    >
                      <span>{opt.label}</span>
                      {opt.isPro && !isProOrHigher && !active && (
                        <span className="text-[8px] font-mono text-amber-300 font-bold">
                          PRO
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-mono uppercase text-zinc-400">
                Title Effect Engine
              </label>
              <div className="flex flex-wrap gap-1.5">
                {TITLE_FX_OPTIONS.map((opt) => {
                  const active = titleEffect === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTitleEffect(opt.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 border transition-all cursor-pointer ${
                        active
                          ? "bg-white text-zinc-950 border-white font-semibold"
                          : "bg-zinc-950/70 border-white/10 text-zinc-300 hover:border-zinc-500"
                      }`}
                    >
                      <span>{opt.label}</span>
                      {opt.isPro && !isProOrHigher && !active && (
                        <span className="text-[8px] font-mono text-amber-300 font-bold">
                          PRO
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Hero Style & Social Chips Style */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/5">
            <div className="space-y-2">
              <label className="text-xs font-mono uppercase text-zinc-400">
                Hero Header Mode
              </label>
              <div className="flex flex-wrap gap-1.5">
                {HERO_STYLE_OPTIONS.map((opt) => {
                  const active = heroStyle === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setHeroStyle(opt.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 border transition-all cursor-pointer ${
                        active
                          ? "bg-white text-zinc-950 border-white font-semibold"
                          : "bg-zinc-950/70 border-white/10 text-zinc-300 hover:border-zinc-500"
                      }`}
                    >
                      <span>{opt.label}</span>
                      {opt.isPro && !isProOrHigher && !active && (
                        <span className="text-[8px] font-mono text-amber-300 font-bold">
                          PRO
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-mono uppercase text-zinc-400">
                Social Icons Style
              </label>
              <div className="flex flex-wrap gap-1.5">
                {SOCIAL_STYLE_OPTIONS.map((opt) => {
                  const active = socialStyle === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSocialStyle(opt.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 border transition-all cursor-pointer ${
                        active
                          ? "bg-white text-zinc-950 border-white font-semibold"
                          : "bg-zinc-950/70 border-white/10 text-zinc-300 hover:border-zinc-500"
                      }`}
                    >
                      <span>{opt.label}</span>
                      {opt.isPro && !isProOrHigher && !active && (
                        <span className="text-[8px] font-mono text-amber-300 font-bold">
                          PRO
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Optional Hero Banner URL */}
          {heroStyle === "FULL_BLEED" && (
            <div className="p-3.5 rounded-xl bg-zinc-950/70 border border-white/10 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-mono uppercase text-zinc-400">
                  Full-Bleed Banner URL (Optional HTTPS)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {WALLPAPER_PRESETS.slice(0, 3).map((wp) => (
                    <button
                      key={wp.id}
                      type="button"
                      onClick={() => setHeroBannerUrl(wp.url)}
                      className="px-2 py-0.5 rounded bg-zinc-900 border border-white/10 text-[10px] font-mono text-zinc-300 hover:text-white cursor-pointer"
                    >
                      {wp.label}
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="url"
                value={heroBannerUrl}
                onChange={(e) => setHeroBannerUrl(e.target.value)}
                placeholder="Leave blank for accent radial mesh or paste https://..."
                className="w-full px-3 py-1.5 rounded-lg bg-zinc-900 border border-white/10 text-xs font-mono text-white focus:outline-none focus:border-zinc-400"
              />
            </div>
          )}

          {/* Motion Switches */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-white/5">
            <button
              type="button"
              onClick={() => setScrollAutoActivate((prev) => !prev)}
              className={`rounded-xl p-3 border text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
                scrollAutoActivate
                  ? "bg-zinc-800 border-white/50 text-white"
                  : "bg-zinc-950/60 border-white/10 text-zinc-300 hover:border-zinc-500"
              }`}
            >
              <div>
                <p className="text-xs font-semibold flex items-center gap-1.5">
                  <span>Scroll Center Activation</span>
                  {!isProOrHigher && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-400/15 border border-amber-400/30 text-amber-300 text-[8px] font-mono">
                      PRO
                    </span>
                  )}
                </p>
                <p className="text-[10px] text-zinc-400 mt-0.5">
                  Trigger Kinetic card wipe as cards cross screen center
                </p>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                  scrollAutoActivate
                    ? "bg-emerald-500 text-zinc-950"
                    : "bg-zinc-800 text-zinc-400"
                }`}
              >
                {scrollAutoActivate ? "ON" : "OFF"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setStickyMobileBar((prev) => !prev)}
              className={`rounded-xl p-3 border text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
                stickyMobileBar
                  ? "bg-zinc-800 border-white/50 text-white"
                  : "bg-zinc-950/60 border-white/10 text-zinc-300 hover:border-zinc-500"
              }`}
            >
              <div>
                <p className="text-xs font-semibold flex items-center gap-1.5">
                  <span>Sticky Mobile Navbar</span>
                  {!isProOrHigher && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-400/15 border border-amber-400/30 text-amber-300 text-[8px] font-mono">
                      PRO
                    </span>
                  )}
                </p>
                <p className="text-[10px] text-zinc-400 mt-0.5">
                  Reveal frosted mobile mini-bar once hero scrolls past 75%
                </p>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                  stickyMobileBar
                    ? "bg-emerald-500 text-zinc-950"
                    : "bg-zinc-800 text-zinc-400"
                }`}
              >
                {stickyMobileBar ? "ON" : "OFF"}
              </span>
            </button>
          </div>
        </section>

        {/* SECTION 2.7: PAGE LAYOUT & PUBLIC FILTERS */}
        <section
          id="section-layout"
          className="scroll-mt-24 tactile-card p-5 rounded-2xl border border-white/10 bg-zinc-900/60 backdrop-blur-md space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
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
            {LAYOUT_MODE_OPTIONS.map((opt) => {
              const active = layoutMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLayoutMode(opt.id)}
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
            onClick={() => setEnablePublicFilters((prev) => !prev)}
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

        {/* SECTION 2.6: PRO WIDGETS SUITE */}
        <ProWidgetsSection
          value={proWidgets}
          isProOrHigher={isProOrHigher}
          accentColor={accentColor}
          onChange={setProWidgets}
        />

        {/* SECTION 3: BUTTON GEOMETRY & STYLES */}
        <ButtonGeometrySelector
          btnRadius={btnRadius}
          btnStyle={btnStyle}
          btnColor={btnColor}
          btnTextColor={btnTextColor}
          pageBgColor={bgValue}
          cardStyle={cardStyle}
          accentColor={accentColor}
          isProOrHigher={isProOrHigher}
          onChangeRadius={setBtnRadius}
          onChangeStyle={setBtnStyle}
          onChangeColor={handleBtnColorChange}
          onChangeTextColor={setBtnTextColor}
          onChangeCardStyle={setCardStyle}
        />

        {/* SECTION 4: TYPOGRAPHY & FONT FAMILY */}
        <div id="section-typography" className="scroll-mt-24">
          <TypographySelector
            fontFamily={fontFamily}
            titleWeight={titleWeight}
            onChangeFont={setFontFamily}
            onChangeWeight={setTitleWeight}
          />
        </div>

        {/* Tip Box */}
        <div className="tactile-card p-4 rounded-xl border border-white/5 bg-zinc-900/40 flex items-center space-x-3">
          <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
          <p className="text-xs text-zinc-400">
            Themes automatically sync with your public URL (<code className="text-white">/{username}</code>) with high-contrast accessibility standards and dark-mode optimization.
          </p>
        </div>
      </section>

      {/* RIGHT 40% LIVE PREVIEW PANEL */}
      <PhonePreview
        items={studioLinks}
        username={username}
        displayName={displayName}
        bio={bio}
        avatarUrl={avatarUrl}
        socialLinks={socialLinks}
        theme={{
          bgType,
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
          heroBannerUrl: heroBannerUrl.trim() ? heroBannerUrl.trim() : null,
          socialStyle,
          scrollAutoActivate,
          stickyMobileBar,
          layoutMode,
          enablePublicFilters,
          proWidgets,
          btnRadius,
          btnStyle,
          btnColor,
          btnTextColor,
          textColor,
          fontFamily,
        }}
        className={mobileTab === "preview" ? "flex" : "hidden lg:flex"}
      />
    </main>
  );

}
