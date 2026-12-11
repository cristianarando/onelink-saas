"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Save,
  Check,
  User,
  Sliders,
  AlertCircle,
  Eye,
  Palette,
  Sparkles,
  Shapes,
  LayoutGrid,
  RotateCcw,
} from "lucide-react";
import type { ThemePreset } from "@/components/studio/appearance/ThemePresetCard";
import {
  ButtonGeometrySelector,
  type ButtonSurfaceStyle,
} from "@/components/studio/appearance/ButtonGeometrySelector";
import { TypographySelector } from "@/components/studio/appearance/TypographySelector";
import { AppearanceIdentityTab } from "@/components/studio/appearance/AppearanceIdentityTab";
import {
  AppearanceThemeTab,
  type SubstratePatternOption,
  type WallpaperPresetOption,
} from "@/components/studio/appearance/AppearanceThemeTab";
import { AppearanceKineticTab } from "@/components/studio/appearance/AppearanceKineticTab";
import {
  AppearanceLayoutTab,
  type LayoutModeOption,
} from "@/components/studio/appearance/AppearanceLayoutTab";
import { normalizeHex6 } from "@/components/studio/appearance/ColorControlField";
import { PhonePreview, type PhonePreviewTheme } from "@/components/studio/PhonePreview";
import { StudioLinkItem } from "@/components/studio/LinkCard";
import {
  getActiveWorkspaceCacheKey,
  getStudioSnapshot,
  setStudioSnapshot,
} from "@/lib/studio-cache";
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

type StudioTabId = "identity" | "themes" | "kinetic" | "buttons" | "layout";

const SUBSTRATE_PATTERNS: readonly SubstratePatternOption[] = [
  { id: "MINIMAL", label: "Minimal Clean", description: "Pure surface", isPro: false },
  { id: "AURORA", label: "Aurora Glow", description: "Soft radial nebula", isPro: true },
  { id: "GRID", label: "Arch Grid", description: "28px hairline grid", isPro: true },
  { id: "DOTS", label: "Dot Matrix", description: "20px precision dots", isPro: true },
  { id: "CONTOUR", label: "Topo Contour", description: "Layered topo rings", isPro: true },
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

const LAYOUT_MODE_OPTIONS: readonly LayoutModeOption[] = [
  { id: "CLASSIC", label: "Classic Column", description: "Centered 480px stack", isPro: false },
  { id: "BENTO", label: "Desktop Bento", description: "Sticky sidebar + 3-col grid", isPro: true },
  { id: "GROUPED", label: "Grouped Sections", description: "Organized by category", isPro: true },
  {
    id: "LIST",
    label: "Compact Directory",
    description: "Dense ~50px rows on mobile & desktop (Spotlight cards stay hero)",
    isPro: true,
  },
];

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
] as const;

const THEME_PRESETS: ThemePreset[] = CANONICAL_THEME_PRESETS;
const KINETIC_STARTER_PRESETS: ThemePreset[] = THEME_PRESETS.filter(
  (p) => p.cardStyle === "KINETIC_SLASH"
);

const WALLPAPER_PRESETS: readonly WallpaperPresetOption[] = [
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

  for (const preset of THEME_PRESETS) {
    if (
      preset.bgValue.toLowerCase() === bg &&
      preset.btnColor.toLowerCase() === btn &&
      matchesPresetModifiers(preset)
    ) {
      return preset;
    }
  }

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
    if (
      (bg === "#f4f4f5" || bg === "#fafafa" || bg === "#f8fafc") &&
      (btn === "#ffffff" || btn === "#18181b")
    ) {
      return THEME_PRESETS.find((p) => p.id === "minimalist-paper");
    }
  }

  return undefined;
}

interface AppearanceSnapshot {
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  selectedThemeId: string;
  isCustomMode: boolean;
  bgType: "SOLID" | "GRADIENT" | "IMAGE";
  bgValue: string;
  bgPattern: BgPattern;
  bgScrimOpacity: number;
  bgBlur: number;
  cardStyle: CardSurfaceStyle;
  heroArtwork: HeroArtworkId;
  accentColor: string;
  particleEffect: ParticleEffect;
  titleEffect: TitleEffect;
  heroStyle: HeroStyle;
  heroBannerUrl: string;
  socialStyle: SocialChipsStyle;
  scrollAutoActivate: boolean;
  stickyMobileBar: boolean;
  layoutMode: ProfileLayoutMode;
  enablePublicFilters: boolean;
  proWidgets: ProWidgetsConfig;
  btnRadius: number;
  btnStyle: ButtonSurfaceStyle;
  btnColor: string;
  btnTextColor: string;
  textColor: string;
  fontFamily: string;
  titleWeight: "font-normal" | "font-medium" | "font-semibold" | "font-bold";
}

export default function StudioAppearancePage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<StudioTabId>("themes");
  const [profileId, setProfileId] = useState<string>("");
  const [username, setUsername] = useState<string>("");
  const [initialUsername, setInitialUsername] = useState<string>("");
  const [checkingUsername, setCheckingUsername] = useState<boolean>(false);
  const [usernameStatus, setUsernameStatus] = useState<{
    available: boolean;
    reason?: string;
  } | null>(null);

  const [avatarUrl, setAvatarUrl] = useState<string>(PRESET_AVATARS[0].url);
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
  const [titleWeight, setTitleWeight] = useState<
    "font-normal" | "font-medium" | "font-semibold" | "font-bold"
  >("font-semibold");
  const [displayName, setDisplayName] = useState<string>("");
  const [bio, setBio] = useState<string>("");
  const [saved, setSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [studioLinks, setStudioLinks] = useState<StudioLinkItem[]>([]);
  const [socialLinks, setSocialLinks] = useState<SocialLinkItem[]>([]);
  const [mobileTab, setMobileTab] = useState<"editor" | "preview">("editor");
  const [savedSnapshot, setSavedSnapshot] = useState<AppearanceSnapshot | null>(
    null
  );

  const currentSnapshot: AppearanceSnapshot = useMemo(
    () => ({
      username,
      displayName,
      bio,
      avatarUrl,
      selectedThemeId,
      isCustomMode,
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
      heroBannerUrl,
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
    }),
    [
      username,
      displayName,
      bio,
      avatarUrl,
      selectedThemeId,
      isCustomMode,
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
      heroBannerUrl,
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
    ]
  );

  const hasUnsavedChanges = useMemo(() => {
    if (!savedSnapshot) return false;
    return JSON.stringify(currentSnapshot) !== JSON.stringify(savedSnapshot);
  }, [currentSnapshot, savedSnapshot]);

  const activeFxCount = useMemo(() => {
    let count = 0;
    if (cardStyle === "KINETIC_SLASH") count += 1;
    if (particleEffect !== "NONE") count += 1;
    if (titleEffect !== "STATIC") count += 1;
    if (heroStyle !== "COMPACT") count += 1;
    if (socialStyle !== "DEFAULT") count += 1;
    if (scrollAutoActivate) count += 1;
    if (stickyMobileBar) count += 1;
    return count;
  }, [
    cardStyle,
    particleEffect,
    titleEffect,
    heroStyle,
    socialStyle,
    scrollAutoActivate,
    stickyMobileBar,
  ]);

  const activeWidgetCount = useMemo(() => {
    let count = 0;
    if (proWidgets.audio.enabled) count += 1;
    if (proWidgets.metricTile.enabled) count += 1;
    if (proWidgets.teaser.enabledEverywhere) count += 1;
    if (proWidgets.contactCta.enabled) count += 1;
    return count;
  }, [proWidgets]);

  const applySnapshot = (snap: AppearanceSnapshot) => {
    setUsername(snap.username);
    setDisplayName(snap.displayName);
    setBio(snap.bio);
    setAvatarUrl(snap.avatarUrl);
    setSelectedThemeId(snap.selectedThemeId);
    setIsCustomMode(snap.isCustomMode);
    setBgType(snap.bgType);
    setBgValue(snap.bgValue);
    setBgPattern(snap.bgPattern);
    setBgScrimOpacity(snap.bgScrimOpacity);
    setBgBlur(snap.bgBlur);
    setCardStyle(snap.cardStyle);
    setHeroArtwork(snap.heroArtwork);
    setAccentColor(snap.accentColor);
    setParticleEffect(snap.particleEffect);
    setTitleEffect(snap.titleEffect);
    setHeroStyle(snap.heroStyle);
    setHeroBannerUrl(snap.heroBannerUrl);
    setSocialStyle(snap.socialStyle);
    setScrollAutoActivate(snap.scrollAutoActivate);
    setStickyMobileBar(snap.stickyMobileBar);
    setLayoutMode(snap.layoutMode);
    setEnablePublicFilters(snap.enablePublicFilters);
    setProWidgets(snap.proWidgets);
    setBtnRadius(snap.btnRadius);
    setBtnStyle(snap.btnStyle);
    setBtnColor(snap.btnColor);
    setBtnTextColor(snap.btnTextColor);
    setTextColor(snap.textColor);
    setFontFamily(snap.fontFamily);
    setTitleWeight(snap.titleWeight);
  };

  const cleanHandle = username.replace(/^@/, "").toLowerCase().trim();
  const isCheckingHandle =
    Boolean(cleanHandle) && cleanHandle !== initialUsername && cleanHandle.length >= 3;
  const effectiveUsernameStatus = isCheckingHandle ? usernameStatus : null;
  const effectiveCheckingUsername = isCheckingHandle && checkingUsername;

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

  useEffect(() => {
    let isMounted = true;
    const loadData = async () => {
      const cacheKey = getActiveWorkspaceCacheKey();
      const cached = getStudioSnapshot(cacheKey);
      if (cached && isMounted) {
        if (cached.profileId) setProfileId(cached.profileId);
        if (cached.username) {
          setUsername(cached.username);
          setInitialUsername(cached.username);
        }
        if (cached.displayName) setDisplayName(cached.displayName);
        if (typeof cached.bio === "string") setBio(cached.bio);
        if (cached.avatarUrl) setAvatarUrl(cached.avatarUrl);
        if (Array.isArray(cached.links)) setStudioLinks(cached.links);
        if (Array.isArray(cached.socialLinks)) setSocialLinks(cached.socialLinks);
        if (cached.theme) {
          const t = cached.theme;
          if (t.bgType === "SOLID" || t.bgType === "GRADIENT" || t.bgType === "IMAGE") {
            setBgType(t.bgType);
          }
          if (t.bgValue) setBgValue(t.bgValue);
          if (t.bgPattern) setBgPattern(t.bgPattern as BgPattern);
          if (typeof t.bgScrimOpacity === "number") setBgScrimOpacity(t.bgScrimOpacity);
          if (typeof t.bgBlur === "number") setBgBlur(t.bgBlur);
          if (t.cardStyle) setCardStyle(t.cardStyle as CardSurfaceStyle);
          if (t.heroArtwork) setHeroArtwork(t.heroArtwork as HeroArtworkId);
          if (t.accentColor) setAccentColor(normalizeHex6(t.accentColor));
          if (t.particleEffect) setParticleEffect(t.particleEffect as ParticleEffect);
          if (t.titleEffect) setTitleEffect(t.titleEffect as TitleEffect);
          if (t.heroStyle) setHeroStyle(t.heroStyle as HeroStyle);
          if (typeof t.heroBannerUrl === "string") setHeroBannerUrl(t.heroBannerUrl);
          if (t.socialStyle) setSocialStyle(t.socialStyle as SocialChipsStyle);
          if (typeof t.scrollAutoActivate === "boolean") setScrollAutoActivate(t.scrollAutoActivate);
          if (typeof t.stickyMobileBar === "boolean") setStickyMobileBar(t.stickyMobileBar);
          if (t.layoutMode) setLayoutMode(t.layoutMode as ProfileLayoutMode);
          if (typeof t.enablePublicFilters === "boolean") setEnablePublicFilters(t.enablePublicFilters);
          if (t.proWidgets) setProWidgets(sanitizeProWidgetsConfig(t.proWidgets));
          if (typeof t.btnRadius === "number") setBtnRadius(t.btnRadius);
          if (t.btnStyle) setBtnStyle(t.btnStyle as ButtonSurfaceStyle);
          if (t.btnColor) setBtnColor(t.btnColor);
          if (t.btnTextColor) setBtnTextColor(t.btnTextColor);
          if (t.textColor) setTextColor(t.textColor);
          if (t.fontFamily) setFontFamily(t.fontFamily);
        }
      }

      let targetUsername = "";
      let targetProfileId = "";
      let workspaceIsPro = false;
      const activeWs = localStorage.getItem("onelink_active_workspace");
      if (activeWs) {
        try {
          const parsedWs = JSON.parse(activeWs);
          if (parsedWs.ownerUsername) targetUsername = parsedWs.ownerUsername;
          if (parsedWs.ownerProfileId) targetProfileId = parsedWs.ownerProfileId;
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
        if (isMounted) router.push("/login");
        return;
      }

      if (targetProfileId && isMounted) setProfileId(targetProfileId);
      if (targetUsername && isMounted) {
        setUsername(targetUsername);
        setInitialUsername(targetUsername);
      }

      try {
        const p =
          (!activeWs ? await fetchMyProfile() : null) ||
          (await fetchProfile(targetUsername));

        if (p && isMounted) {
          let loadedLinks: StudioLinkItem[] = [];
          let loadedSocials: SocialLinkItem[] = [];
          if (p.id) {
            setProfileId(p.id);
            if (Array.isArray(p.socialLinks)) {
              loadedSocials = p.socialLinks;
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
                loadedLinks = (linksRes as Array<Record<string, unknown>>).map(
                  (l, idx) => ({
                    id: String(l.id),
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
                  })
                );
                setStudioLinks(loadedLinks);
              }
            } catch {
              // Keep previously cached links on transient failure
            }
          } else if (targetProfileId) {
            setProfileId(targetProfileId);
          }

          const nextUsername = p.username || targetUsername;
          const nextAvatar = p.avatarUrl || PRESET_AVATARS[0].url;
          const nextDisplayName = p.title || "";
          const nextBio = p.bio || "";
          setUsername(nextUsername);
          setInitialUsername(nextUsername);
          setAvatarUrl(nextAvatar);
          setDisplayName(nextDisplayName);
          setBio(nextBio);

          const activeThemeData = p.customTheme || p.theme;
          if (activeThemeData) {
            const loadedBgType: "SOLID" | "GRADIENT" | "IMAGE" =
              activeThemeData.bgType === "GRADIENT" ||
              activeThemeData.bgType === "IMAGE"
                ? activeThemeData.bgType
                : "SOLID";
            const loadedBgValue = activeThemeData.bgValue || "#09090b";
            const loadedPattern = (activeThemeData.bgPattern as BgPattern) || "MINIMAL";
            const loadedScrim =
              typeof activeThemeData.bgScrimOpacity === "number"
                ? activeThemeData.bgScrimOpacity
                : 62;
            const loadedBlur =
              typeof activeThemeData.bgBlur === "number" ? activeThemeData.bgBlur : 0;
            const loadedCardStyle =
              (activeThemeData.cardStyle as CardSurfaceStyle) || "DEFAULT";
            const loadedArtwork =
              (activeThemeData.heroArtwork as HeroArtworkId) || "none";
            const loadedAccent = normalizeHex6(
              activeThemeData.accentColor || activeThemeData.btnColor
            );
            const loadedParticles =
              (activeThemeData.particleEffect as ParticleEffect) || "NONE";
            const loadedTitleFx =
              (activeThemeData.titleEffect as TitleEffect) || "STATIC";
            const loadedHeroStyle =
              (activeThemeData.heroStyle as HeroStyle) || "COMPACT";
            const loadedBannerUrl = activeThemeData.heroBannerUrl || "";
            const loadedSocialStyle =
              (activeThemeData.socialStyle as SocialChipsStyle) || "DEFAULT";
            const loadedScrollActivate = Boolean(activeThemeData.scrollAutoActivate);
            const loadedStickyBar = Boolean(activeThemeData.stickyMobileBar);
            const loadedLayout =
              (activeThemeData.layoutMode as ProfileLayoutMode) || "CLASSIC";
            const loadedFilters = Boolean(activeThemeData.enablePublicFilters);
            const loadedWidgets = sanitizeProWidgetsConfig(
              activeThemeData.proWidgets
            );
            const loadedBtnRadius =
              typeof activeThemeData.btnRadius === "number"
                ? activeThemeData.btnRadius
                : 9999;
            const loadedBtnStyle = (activeThemeData.btnStyle ||
              "FILLED") as ButtonSurfaceStyle;
            const loadedBtnColor = activeThemeData.btnColor || "#18181b";
            const loadedBtnTextColor = activeThemeData.btnTextColor || "#fafafa";
            const loadedTextColor = activeThemeData.textColor || "#fafafa";
            const loadedFontFamily = activeThemeData.fontFamily || "Geist";

            const matchingPreset = findMatchingPreset(activeThemeData);
            const snap: AppearanceSnapshot = {
              username: nextUsername,
              displayName: nextDisplayName,
              bio: nextBio,
              avatarUrl: nextAvatar,
              selectedThemeId: matchingPreset ? matchingPreset.id : "custom",
              isCustomMode: !matchingPreset,
              bgType: loadedBgType,
              bgValue: loadedBgValue,
              bgPattern: loadedPattern,
              bgScrimOpacity: loadedScrim,
              bgBlur: loadedBlur,
              cardStyle: loadedCardStyle,
              heroArtwork: loadedArtwork,
              accentColor: loadedAccent,
              particleEffect: loadedParticles,
              titleEffect: loadedTitleFx,
              heroStyle: loadedHeroStyle,
              heroBannerUrl: loadedBannerUrl,
              socialStyle: loadedSocialStyle,
              scrollAutoActivate: loadedScrollActivate,
              stickyMobileBar: loadedStickyBar,
              layoutMode: loadedLayout,
              enablePublicFilters: loadedFilters,
              proWidgets: loadedWidgets,
              btnRadius: loadedBtnRadius,
              btnStyle: loadedBtnStyle,
              btnColor: loadedBtnColor,
              btnTextColor: loadedBtnTextColor,
              textColor: loadedTextColor,
              fontFamily: loadedFontFamily,
              titleWeight: "font-semibold",
            };

            applySnapshot(snap);
            setSavedSnapshot(snap);
            setStudioSnapshot(cacheKey, {
              profileId: p.id,
              username: nextUsername,
              displayName: nextDisplayName,
              bio: nextBio,
              avatarUrl: nextAvatar,
              links: loadedLinks.length > 0 ? loadedLinks : undefined,
              socialLinks: loadedSocials.length > 0 ? loadedSocials : undefined,
              theme: {
                bgType: loadedBgType,
                bgValue: loadedBgValue,
                bgPattern: loadedPattern,
                bgScrimOpacity: loadedScrim,
                bgBlur: loadedBlur,
                cardStyle: loadedCardStyle,
                heroArtwork: loadedArtwork === "none" ? null : loadedArtwork,
                accentColor: loadedAccent,
                particleEffect: loadedParticles,
                titleEffect: loadedTitleFx,
                heroStyle: loadedHeroStyle,
                heroBannerUrl: loadedBannerUrl || null,
                socialStyle: loadedSocialStyle,
                scrollAutoActivate: loadedScrollActivate,
                stickyMobileBar: loadedStickyBar,
                layoutMode: loadedLayout,
                enablePublicFilters: loadedFilters,
                proWidgets: loadedWidgets,
                btnRadius: loadedBtnRadius,
                btnStyle: loadedBtnStyle,
                btnColor: loadedBtnColor,
                btnTextColor: loadedBtnTextColor,
                textColor: loadedTextColor,
                fontFamily: loadedFontFamily,
              },
            });
            return;
          }
        }
      } catch (err) {
        console.warn("Could not fetch profile from server:", err);
      }

      try {
        const workspaceKey = targetUsername
          ? `onelink_studio_appearance_${targetUsername}`
          : null;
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

  const markCustomEdited = () => {
    setIsCustomMode(true);
    setSelectedThemeId("custom");
  };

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
    if (preset.layoutMode) {
      setLayoutMode(preset.layoutMode);
    }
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
  };

  const handleApplyMonochromeNoir = () => {
    setBgType("SOLID");
    setBgValue("#09090b");
    setTextColor("#fafafa");
    setAccentColor("#fafafa");
    setBtnColor("#121215");
    setBtnTextColor("#fafafa");
    markCustomEdited();
  };

  const handleBtnColorChange = (newColor: string) => {
    setBtnColor(newColor);
    markCustomEdited();
  };

  const handleCustomBgChange = (
    newBg: string,
    type: "SOLID" | "GRADIENT" | "IMAGE"
  ) => {
    setBgType(type);
    setBgValue(newBg);
    markCustomEdited();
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
      const workspaceKey = cleanUser
        ? `onelink_studio_appearance_${cleanUser}`
        : "onelink_studio_appearance";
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
      setSavedSnapshot(currentSnapshot);
      setSaved(true);

      const previewTheme: PhonePreviewTheme = {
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
        heroBannerUrl: safeBannerUrl,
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
      };
      setStudioSnapshot(getActiveWorkspaceCacheKey(), {
        profileId: activeProfileId,
        username: cleanUser,
        displayName,
        bio,
        avatarUrl,
        theme: previewTheme,
      });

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

  const tabs: Array<{
    id: StudioTabId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
  }> = [
    { id: "identity", label: "Identity", icon: User },
    { id: "themes", label: "Themes & Canvas", icon: Palette },
    {
      id: "kinetic",
      label: "Kinetic FX",
      icon: Sparkles,
      badge: activeFxCount > 0 ? String(activeFxCount) : undefined,
    },
    { id: "buttons", label: "Buttons & Type", icon: Shapes },
    {
      id: "layout",
      label: "Layout & Widgets",
      icon: LayoutGrid,
      badge: activeWidgetCount > 0 ? String(activeWidgetCount) : undefined,
    },
  ];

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
        } lg:flex w-full lg:w-[60%] flex-col p-3.5 sm:p-7 lg:p-8 pb-24 sm:pb-8 h-full overflow-y-auto space-y-5 custom-scrollbar`}
      >
        {/* Header with Unsaved Indicator, Reset & Save */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/5">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                <span className="sm:hidden">Appearance</span>
                <span className="hidden sm:inline">Appearance Studio</span>
              </h1>
              {hasUnsavedChanges && (
                <span className="px-2 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/35 text-amber-300 text-[10px] font-mono font-semibold">
                  Unsaved
                </span>
              )}
            </div>
            <p className="hidden sm:block text-xs text-zinc-400 mt-1">
              Customize identity, canvas colors, Kinetic FX, typography, Bento layout &amp; Pro Widgets
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasUnsavedChanges && savedSnapshot && (
              <button
                type="button"
                onClick={() => applySnapshot(savedSnapshot)}
                className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white px-3 py-1.5 text-xs font-medium transition cursor-pointer"
                title="Revert unsaved edits"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="inline-flex items-center space-x-1.5 bg-white text-zinc-950 hover:bg-zinc-200 disabled:opacity-75 rounded-full px-4 py-1.5 sm:px-5 sm:py-2 text-xs sm:text-sm font-semibold transition-all active:scale-95 shadow-sm cursor-pointer shrink-0"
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
        </div>

        {saveError && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2 animate-in fade-in">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{saveError}</span>
          </div>
        )}

        {/* 5-TAB NAVIGATION BAR */}
        <nav
          aria-label="Appearance Studio tabs"
          className="sticky -top-3.5 sm:-top-7 lg:-top-8 z-20 -mx-1 px-1.5 py-2 bg-[#09090b]/90 backdrop-blur-md border-b border-white/5 flex items-center gap-1.5 overflow-x-auto custom-scrollbar"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer shrink-0 border ${
                  active
                    ? "bg-white text-zinc-950 border-white font-semibold shadow-sm"
                    : "bg-zinc-900/90 border-white/10 text-zinc-300 hover:text-white hover:border-white/25"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[9px] font-mono font-bold ${
                      active
                        ? "bg-zinc-950 text-white"
                        : "bg-white/10 text-zinc-200"
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* ACTIVE TAB PANEL */}
        {activeTab === "identity" && (
          <AppearanceIdentityTab
            username={username}
            displayName={displayName}
            bio={bio}
            avatarUrl={avatarUrl}
            showAvatarPicker={showAvatarPicker}
            customAvatarInput={customAvatarInput}
            effectiveCheckingUsername={effectiveCheckingUsername}
            effectiveUsernameStatus={effectiveUsernameStatus}
            presetAvatars={PRESET_AVATARS}
            onChangeUsername={setUsername}
            onChangeDisplayName={setDisplayName}
            onChangeBio={setBio}
            onChangeAvatarUrl={setAvatarUrl}
            onToggleAvatarPicker={() => setShowAvatarPicker((prev) => !prev)}
            onCloseAvatarPicker={() => setShowAvatarPicker(false)}
            onChangeCustomAvatarInput={setCustomAvatarInput}
          />
        )}

        {activeTab === "themes" && (
          <AppearanceThemeTab
            presets={THEME_PRESETS}
            selectedThemeId={selectedThemeId}
            isCustomMode={isCustomMode}
            bgType={bgType}
            bgValue={bgValue}
            bgPattern={bgPattern}
            bgScrimOpacity={bgScrimOpacity}
            bgBlur={bgBlur}
            textColor={textColor}
            accentColor={accentColor}
            btnColor={btnColor}
            heroArtwork={heroArtwork}
            isProOrHigher={isProOrHigher}
            substratePatterns={SUBSTRATE_PATTERNS}
            wallpaperPresets={WALLPAPER_PRESETS}
            onSelectPreset={handleSelectPreset}
            onApplyMonochromeNoir={handleApplyMonochromeNoir}
            onChangeBgType={(t) => {
              setBgType(t);
              markCustomEdited();
            }}
            onChangeBgValue={handleCustomBgChange}
            onChangeBgPattern={setBgPattern}
            onChangeBgScrimOpacity={setBgScrimOpacity}
            onChangeBgBlur={setBgBlur}
            onChangeTextColor={(val) => {
              setTextColor(val);
              markCustomEdited();
            }}
            onChangeAccentColor={(val) => {
              setAccentColor(normalizeHex6(val));
              markCustomEdited();
            }}
            onChangeHeroArtwork={setHeroArtwork}
          />
        )}

        {activeTab === "kinetic" && (
          <AppearanceKineticTab
            cardStyle={cardStyle}
            accentColor={accentColor}
            btnColor={btnColor}
            btnTextColor={btnTextColor}
            particleEffect={particleEffect}
            titleEffect={titleEffect}
            heroStyle={heroStyle}
            heroBannerUrl={heroBannerUrl}
            socialStyle={socialStyle}
            scrollAutoActivate={scrollAutoActivate}
            stickyMobileBar={stickyMobileBar}
            selectedThemeId={selectedThemeId}
            isCustomMode={isCustomMode}
            isProOrHigher={isProOrHigher}
            starterPresets={KINETIC_STARTER_PRESETS}
            wallpaperPresets={WALLPAPER_PRESETS}
            particleOptions={PARTICLE_OPTIONS}
            titleFxOptions={TITLE_FX_OPTIONS}
            heroStyleOptions={HERO_STYLE_OPTIONS}
            socialStyleOptions={SOCIAL_STYLE_OPTIONS}
            onToggleKineticCards={() =>
              setCardStyle((prev) =>
                prev === "KINETIC_SLASH" ? "DEFAULT" : "KINETIC_SLASH"
              )
            }
            onSelectStarterPreset={handleSelectPreset}
            onChangeAccentColor={(val) => {
              setAccentColor(normalizeHex6(val));
              markCustomEdited();
            }}
            onChangeBtnColor={handleBtnColorChange}
            onChangeBtnTextColor={(val) => {
              setBtnTextColor(val);
              markCustomEdited();
            }}
            onChangeParticleEffect={setParticleEffect}
            onChangeTitleEffect={setTitleEffect}
            onChangeHeroStyle={setHeroStyle}
            onChangeHeroBannerUrl={setHeroBannerUrl}
            onChangeSocialStyle={setSocialStyle}
            onToggleScrollAutoActivate={() => setScrollAutoActivate((p) => !p)}
            onToggleStickyMobileBar={() => setStickyMobileBar((p) => !p)}
          />
        )}

        {activeTab === "buttons" && (
          <div className="space-y-6">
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
              onChangeStyle={(s) => {
                setBtnStyle(s);
                markCustomEdited();
              }}
              onChangeColor={handleBtnColorChange}
              onChangeTextColor={(c) => {
                setBtnTextColor(c);
                markCustomEdited();
              }}
              onChangeCardStyle={setCardStyle}
            />

            <TypographySelector
              fontFamily={fontFamily}
              titleWeight={titleWeight}
              onChangeFont={setFontFamily}
              onChangeWeight={setTitleWeight}
            />
          </div>
        )}

        {activeTab === "layout" && (
          <AppearanceLayoutTab
            layoutMode={layoutMode}
            enablePublicFilters={enablePublicFilters}
            layoutOptions={LAYOUT_MODE_OPTIONS}
            proWidgets={proWidgets}
            accentColor={accentColor}
            isProOrHigher={isProOrHigher}
            onChangeLayoutMode={setLayoutMode}
            onTogglePublicFilters={() => setEnablePublicFilters((p) => !p)}
            onChangeProWidgets={setProWidgets}
          />
        )}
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
