import React, { Suspense, cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SocialIcon } from "@/components/profile/SocialIcon";
import {
  BentoProfileGrid,
  type PublicProfileLinkItem,
} from "@/components/profile/BentoProfileGrid";
import type {
  HubConfig,
  ProWidgetsConfig,
  PublicProfileMetrics,
} from "@repo/shared";
import { ShareButton } from "@/components/profile/ShareButton";
import { ProfileHeaderActions } from "@/components/profile/ProfileHeaderActions";
import { PageViewTracker } from "@/components/profile/PageViewTracker";
import { getApiBaseUrl } from "@/lib/api-config";
import {
  getSubstrateBackgroundLayers,
  resolveSurfaceTheme,
} from "@/lib/theme-engine";
import { HeroArtworkBanner } from "@/components/profile/HeroArtworkBanner";
import { AmbientParticlesCanvas } from "@/components/fx/AmbientParticlesCanvas";
import { KineticHeroBanner } from "@/components/fx/KineticHeroBanner";
import { KineticSocialChips } from "@/components/fx/KineticSocialChips";
import { MobileStickyBar } from "@/components/fx/MobileStickyBar";
import { TypewriterTitle } from "@/components/fx/TypewriterTitle";
import {
  ProWidgetsBottomDock,
  ProWidgetsTopRow,
} from "@/components/widgets/ProWidgetsDock";

interface ProfileData {
  id: string;
  username: string;
  title: string | null;
  bio: string | null;
  avatarUrl: string | null;
  seoTitle: string | null;
  seoDesc: string | null;
  ogImageUrl: string | null;
  searchIndexing?: boolean;
  vcardEnabled?: boolean;
  isUnpublished?: boolean;
  theme?: {
    name: string;
    bgType: "SOLID" | "GRADIENT" | "IMAGE";
    bgValue: string;
    bgPattern?: string | null;
    btnStyle: "FILLED" | "OUTLINE" | "SHADOW" | "ROUNDED" | "GLASS";
    btnColor: string;
    btnTextColor: string;
    fontFamily: string;
    textColor: string;
  } | null;
  customTheme?: {
    bgType: "SOLID" | "GRADIENT" | "IMAGE";
    bgValue: string;
    bgPattern?: string;
    bgScrimOpacity?: number;
    bgBlur?: number;
    cardStyle?: string;
    heroArtwork?: string | null;
    accentColor?: string | null;
    particleEffect?: string;
    titleEffect?: string;
    heroStyle?: string;
    heroBannerUrl?: string | null;
    socialStyle?: string;
    scrollAutoActivate?: boolean;
    stickyMobileBar?: boolean;
    layoutMode?: string;
    enablePublicFilters?: boolean;
    proWidgets?: ProWidgetsConfig | null;
    btnStyle: "FILLED" | "OUTLINE" | "SHADOW" | "ROUNDED" | "GLASS";
    btnColor: string;
    btnTextColor: string;
    fontFamily: string;
    textColor: string;
    btnRadius: number;
  } | null;
  links: Array<{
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
  }>;
  socialLinks: Array<{
    id: string;
    platform: string;
    url: string;
    position: number;
  }>;
  removeBranding?: boolean;
  planCode?: string;
  publicMetrics?: PublicProfileMetrics | null;
}

const CRISTIAN_ARANDO_DEMO: ProfileData = {
  id: "demo-cristian-arando",
  username: "crisarando",
  title: "Cristian Arando",
  bio: "Scaling distributed systems & building clean developer tools.",
  avatarUrl:
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
  seoTitle: "Cristian Arando | OneLink",
  seoDesc: "Scaling distributed systems & building clean developer tools.",
  ogImageUrl: null,
  theme: {
    name: "Obsidian Carbon",
    bgType: "SOLID",
    bgValue: "#09090b",
    btnStyle: "ROUNDED",
    btnColor: "#18181b",
    btnTextColor: "#fafafa",
    textColor: "#fafafa",
    fontFamily: "Geist",
  },
  links: [
    {
      id: "demo-1",
      title: "Latest Video: 10M req/sec Under the Hood",
      url: "https://youtube.com/watch?v=sysarch",
      type: "LINK",
      position: 0,
      thumbnailUrl: null,
    },
    {
      id: "demo-2",
      title: "Free System Design Architecture Guide",
      url: "https://crisarando.gumroad.com/l/sysdesign",
      type: "LINK",
      position: 1,
      thumbnailUrl: null,
    },
    {
      id: "demo-3",
      title: "Join 15k Engineers on Substack",
      url: "https://newsletter.crisarando.dev",
      type: "LINK",
      position: 2,
      thumbnailUrl: null,
    },
    {
      id: "demo-4",
      title: "Support my work (Buy Me a Coffee)",
      url: "https://buymeacoffee.com/crisarando",
      type: "DONATION",
      position: 3,
      thumbnailUrl: null,
    },
  ],
  socialLinks: [
    { id: "s-1", platform: "GITHUB", url: "https://github.com", position: 0 },
    { id: "s-2", platform: "YOUTUBE", url: "https://youtube.com", position: 1 },
    { id: "s-3", platform: "TWITTER", url: "https://x.com", position: 2 },
    { id: "s-4", platform: "LINKEDIN", url: "https://linkedin.com", position: 3 },
  ],
};

const getProfile = cache(async (username: string): Promise<ProfileData | null> => {
  const cleanUsername = username.replace(/^%40|^@/, "").toLowerCase();
  const apiUrl = getApiBaseUrl();

  try {
    const res = await fetch(`${apiUrl}/api/profiles/${cleanUsername}`, {
      cache: "no-store",
    });

    if (res.ok) {
      return await res.json();
    }

    if (res.status === 404) {
      const data = await res.json().catch(() => null);
      if (
        data?.message &&
        typeof data.message === "string" &&
        data.message.startsWith("PROFILE_UNPUBLISHED:")
      ) {
        return {
          isUnpublished: true,
          id: "",
          username: cleanUsername,
          title: `@${cleanUsername}`,
          bio: null,
          avatarUrl: null,
          seoTitle: null,
          seoDesc: null,
          ogImageUrl: null,
          links: [],
          socialLinks: [],
        };
      }
    }
  } catch {
    // API not reachable, fallback to demo if username matches
  }

  if (cleanUsername === "user" || cleanUsername === "alexrivera") {
    return CRISTIAN_ARANDO_DEMO;
  }

  return null;
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const profile = await getProfile(username);

  if (!profile) {
    return {
      title: "Profile Not Found",
      description: "The requested creator profile does not exist.",
    };
  }

  const cleanUsername = username.replace(/^%40|^@/, "").toLowerCase();

  if (profile.isUnpublished) {
    return {
      title: `@${cleanUsername} is Currently Offline`,
      description: "This creator bio page is temporarily deactivated.",
    };
  }

  const pageTitle = profile.seoTitle || profile.title || `@${cleanUsername}`;
  const pageDesc =
    profile.seoDesc ||
    profile.bio ||
    `Check out all links from @${cleanUsername} on OneLink.`;
  const dynamicOgUrl = profile.ogImageUrl || `/api/og/${cleanUsername}`;

  return {
    title: pageTitle,
    description: pageDesc,
    openGraph: {
      title: pageTitle,
      description: pageDesc,
      images: [
        {
          url: dynamicOgUrl,
          width: 1200,
          height: 630,
          alt: `${pageTitle} — OneLink`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: pageTitle,
      description: pageDesc,
      images: [dynamicOgUrl],
    },
    robots: profile.searchIndexing === false ? { index: false, follow: false } : undefined,
  };
}

function ProfileSkeleton() {
  return (
    <div className="min-h-screen bg-[#09090b] text-[#fafafa] flex flex-col justify-between">
      <header className="sticky top-0 z-40 backdrop-blur-md bg-black/20 border-b border-white/5">
        <div className="flex justify-between items-center w-full max-w-120 mx-auto px-4 py-3">
          <div className="w-10 h-10 rounded-full bg-white/5 animate-pulse" />
          <div className="w-24 h-4 rounded bg-white/10 animate-pulse" />
          <div className="w-10 h-10 rounded-full bg-white/5 animate-pulse" />
        </div>
      </header>

      <main className="w-full max-w-120 mx-auto px-4 flex-1 flex flex-col items-center pt-8 pb-12">
        <div className="w-24 h-24 rounded-full bg-white/10 animate-pulse mb-4" />
        <div className="w-36 h-6 rounded bg-white/10 animate-pulse mb-2" />
        <div className="w-56 h-4 rounded bg-white/5 animate-pulse mb-6" />

        <div className="w-full flex flex-col gap-3.5 mb-8">
          <div className="w-full h-14 rounded-full bg-white/5 animate-pulse" />
          <div className="w-full h-14 rounded-full bg-white/5 animate-pulse" />
          <div className="w-full h-14 rounded-full bg-white/5 animate-pulse" />
        </div>
      </main>

      <footer className="w-full border-t border-white/5 py-8 text-center">
        <div className="w-32 h-4 rounded bg-white/5 animate-pulse mx-auto" />
      </footer>
    </div>
  );
}

async function ProfileContent({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const cleanUsername = username.replace(/^%40|^@/, "").toLowerCase();
  const profile = await getProfile(username);

  if (!profile) {
    notFound();
  }

  if (profile.isUnpublished) {
    return (
      <div className="min-h-screen bg-[#09090b] text-[#fafafa] flex flex-col justify-between items-center p-6 selection:bg-white/20">
        <header className="w-full max-w-md flex justify-between items-center py-4">
          <Link
            href="/"
            className="flex items-center gap-2 font-bold text-base tracking-tight hover:opacity-80 transition-opacity"
          >
            <span className="w-7 h-7 rounded-lg bg-white text-zinc-950 flex items-center justify-center text-xs font-black shadow-sm">
              1
            </span>
            <span className="text-zinc-200">OneLink</span>
          </Link>
          <span className="text-[11px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-full bg-zinc-900 border border-white/10 text-zinc-400">
            Offline Mode
          </span>
        </header>

        <main className="w-full max-w-md mx-auto text-center flex flex-col items-center justify-center py-16 animate-in fade-in zoom-in-95 duration-200">
          <div className="w-16 h-16 rounded-2xl bg-zinc-900 border border-white/10 flex items-center justify-center text-zinc-400 mb-6 shadow-2xl">
            <svg
              className="w-8 h-8"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </svg>
          </div>
          <span className="text-[11px] font-mono uppercase tracking-widest px-3 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 mb-3 font-semibold">
            Bio Deactivated
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mb-2">
            @{cleanUsername} is currently offline
          </h1>
          <p className="text-sm text-zinc-400 max-w-sm mb-8 leading-relaxed">
            This bio page has been temporarily deactivated by the creator. If this is your page, you can reactivate it anytime in Studio Settings.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 w-full max-w-xs">
            <Link
              href="/studio/settings"
              className="flex-1 px-4 py-2.5 rounded-xl bg-white text-zinc-950 font-semibold text-xs sm:text-sm hover:bg-zinc-200 transition-all shadow-md active:scale-95 text-center"
            >
              Reactivate in Studio
            </Link>
            <Link
              href="/"
              className="flex-1 px-4 py-2.5 rounded-xl bg-zinc-900 text-zinc-300 font-medium text-xs sm:text-sm hover:bg-zinc-800 border border-white/10 transition-all text-center"
            >
              Explore OneLink
            </Link>
          </div>
        </main>

        <footer className="w-full border-t border-white/5 py-6 text-center text-xs text-zinc-600">
          © 2026 OneLink Platform • All rights reserved
        </footer>
      </div>
    );
  }

  // Active theme resolution: custom theme takes precedence if defined
  const activeTheme = profile.customTheme || profile.theme;
  const surface = resolveSurfaceTheme({
    bgType: activeTheme?.bgType,
    bgValue: activeTheme?.bgValue,
    bgPattern: profile.customTheme?.bgPattern ?? profile.theme?.bgPattern,
    bgScrimOpacity: profile.customTheme?.bgScrimOpacity,
    bgBlur: profile.customTheme?.bgBlur,
    cardStyle: profile.customTheme?.cardStyle,
    heroArtwork: profile.customTheme?.heroArtwork,
    accentColor: profile.customTheme?.accentColor,
    particleEffect: profile.customTheme?.particleEffect,
    titleEffect: profile.customTheme?.titleEffect,
    heroStyle: profile.customTheme?.heroStyle,
    heroBannerUrl: profile.customTheme?.heroBannerUrl,
    socialStyle: profile.customTheme?.socialStyle,
    scrollAutoActivate: profile.customTheme?.scrollAutoActivate,
    stickyMobileBar: profile.customTheme?.stickyMobileBar,
    layoutMode: profile.customTheme?.layoutMode,
    enablePublicFilters: profile.customTheme?.enablePublicFilters,
    proWidgets: profile.customTheme?.proWidgets,
    textColor: activeTheme?.textColor,
    btnStyle: activeTheme?.btnStyle,
    btnColor: activeTheme?.btnColor,
    btnTextColor: activeTheme?.btnTextColor,
    btnRadius:
      profile.customTheme?.btnRadius ??
      (activeTheme?.btnStyle === "ROUNDED" ? 9999 : 12),
    fontFamily: activeTheme?.fontFamily,
  });
  const bgValue = surface.bgValue;
  const textColor = surface.textColor;
  const btnStyle = surface.btnStyle;
  const btnColor = surface.btnColor;
  const btnTextColor = surface.btnTextColor;
  const btnRadius = surface.btnRadius;
  const isPageLight = surface.isPageLight;
  const isBentoLayout = surface.layoutMode === "BENTO";
  const isGroupedLayout = surface.layoutMode === "GROUPED";
  const isListLayout = surface.layoutMode === "LIST";

  const containerMaxWidthClass = isBentoLayout
    ? "max-w-6xl"
    : isGroupedLayout
      ? "max-w-3xl"
      : isListLayout
        ? "max-w-xl"
        : "max-w-120";

  const bgLayers = getSubstrateBackgroundLayers({
    bgType: activeTheme?.bgType,
    bgValue,
    bgPattern: surface.bgPattern,
    bgScrimOpacity: surface.bgScrimOpacity,
    bgBlur: surface.bgBlur,
    accentColor: surface.accentColor,
    btnColor,
  });

  const containerStyle: React.CSSProperties = {
    ...bgLayers.containerStyle,
    color: textColor,
    fontFamily: surface.bodyFontFamily,
  };

  const displayName = profile.title || `@${cleanUsername}`;
  const avatarFallback = displayName.charAt(0).toUpperCase();

  return (
    <div
      style={containerStyle}
      className="relative min-h-screen flex flex-col justify-between overflow-x-clip scroll-pt-20 selection:bg-white/20 selection:text-white transition-colors duration-300"
    >
      {(bgLayers.wallpaperStyle || bgLayers.scrimStyle || bgLayers.patternStyle) && (
        <div
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
        >
          {bgLayers.wallpaperStyle && (
            <div className="absolute inset-0" style={bgLayers.wallpaperStyle} />
          )}
          {bgLayers.scrimStyle && (
            <div className="absolute inset-0" style={bgLayers.scrimStyle} />
          )}
          {bgLayers.patternStyle && (
            <div className="absolute inset-0" style={bgLayers.patternStyle} />
          )}
        </div>
      )}

      {surface.particleEffect !== "NONE" && (
        <AmbientParticlesCanvas
          mode={surface.particleEffect}
          accentColor={surface.accentColor}
          isLight={isPageLight}
        />
      )}

      {surface.stickyMobileBar && (
        <MobileStickyBar
          sentinelId="ol-profile-hero"
          displayName={displayName}
          username={cleanUsername}
          avatarUrl={profile.avatarUrl}
          accentColor={surface.accentColor}
          isPageLight={isPageLight}
        />
      )}

      <PageViewTracker profileId={profile.id} />

      {/* Top Header Bar */}
      <header
        className={`${surface.stickyMobileBar ? "md:sticky" : "sticky"} top-0 z-40 backdrop-blur-md ${
          isPageLight
            ? "bg-white/75 border-b border-black/10"
            : "bg-black/20 border-b border-white/5"
        }`}
      >
        <div className={`flex justify-between items-center gap-2 w-full ${containerMaxWidthClass} mx-auto px-4 py-2.5 sm:py-3`}>
          <ShareButton
            title={profile.title || undefined}
            username={cleanUsername}
            isPageLight={isPageLight}
          />
          <span
            className={`min-w-0 truncate text-sm font-semibold tracking-tight ${
              isPageLight ? "text-zinc-900" : "text-white/90"
            }`}
          >
            @{cleanUsername}
          </span>
          <ProfileHeaderActions
            username={cleanUsername}
            displayName={displayName}
            bio={profile.bio}
            vcardEnabled={profile.vcardEnabled !== false}
            socialLinks={profile.socialLinks}
            isPageLight={isPageLight}
          />
        </div>
      </header>

      {/* Main Content Column */}
      <main
        className={`w-full ${containerMaxWidthClass} mx-auto px-4 flex-1 relative z-10 ${
          !isBentoLayout && surface.heroStyle === "FULL_BLEED"
            ? "pt-3 pb-12"
            : "pt-6 pb-12"
        } ${
          isBentoLayout
            ? "flex flex-col lg:flex-row lg:items-start gap-8"
            : "flex flex-col items-center"
        }`}
      >
        {/* Creator Identity Header */}
        <div
          id="ol-profile-hero"
          className={`flex flex-col items-center text-center ${
            isBentoLayout
              ? "w-full lg:w-85 lg:shrink-0 lg:sticky lg:top-20 lg:rounded-3xl lg:p-6 lg:border lg:backdrop-blur-md overflow-hidden " +
                (isPageLight
                  ? "lg:bg-white/75 lg:border-black/10"
                  : "lg:bg-black/35 lg:border-white/10")
              : `w-full ${isListLayout || surface.heroStyle === "FULL_BLEED" ? "mb-5" : "mb-8"}`
          }`}
        >
          {surface.heroStyle === "FULL_BLEED" && (
            <KineticHeroBanner
              heroBannerUrl={surface.heroBannerUrl}
              displayName={displayName}
              canvasColor={bgValue}
              accentColor={surface.accentColor}
              className="-mx-4 mb-0 w-[calc(100%+2rem)] sm:rounded-t-2xl"
            />
          )}

          <HeroArtworkBanner
            artworkId={surface.heroArtwork}
            accentColor={surface.accentColor}
            secondaryColor={textColor}
            isLight={isPageLight}
            uid={`pub-${profile.id}`}
            className={`w-full max-w-sm h-24 sm:h-28 mb-4 rounded-2xl border shadow-sm ${
              isPageLight ? "border-black/10" : "border-white/10"
            }`}
          />

          {/* Avatar with Glow Effect */}
          <div
            className={`relative z-10 ${
              surface.heroStyle === "FULL_BLEED" && surface.heroArtwork === "none"
                ? "-mt-10 mb-3"
                : "mb-4"
            }`}
          >
            <div
              className={`w-24 h-24 rounded-full p-0.5 bg-linear-to-tr ${
                isPageLight
                  ? "from-black/20 via-zinc-300 to-black/10 shadow-lg shadow-black/10"
                  : "from-white/30 via-zinc-600 to-white/10 shadow-2xl shadow-black/50"
              }`}
            >
              {profile.avatarUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={profile.avatarUrl}
                  alt={displayName}
                  className="w-full h-full object-cover rounded-full"
                />
              ) : (
                <div
                  className={`w-full h-full rounded-full flex items-center justify-center text-2xl font-bold ${
                    isPageLight
                      ? "bg-zinc-200 text-zinc-900"
                      : "bg-zinc-800 text-white"
                  }`}
                >
                  {avatarFallback}
                </div>
              )}
            </div>
          </div>

          {/* Name */}
          <div className="flex items-center justify-center mb-0.5">
            <TypewriterTitle
              text={displayName}
              effect={surface.titleEffect}
              accentColor={surface.accentColor}
              as="h1"
              className="text-xl md:text-2xl font-bold tracking-tight"
              style={{ fontFamily: surface.headingFontFamily, color: textColor }}
            />
          </div>
          <p
            className={`text-xs font-mono mb-1 ${
              isPageLight ? "text-zinc-600" : "text-zinc-400"
            }`}
          >
            @{cleanUsername}
          </p>

          {/* Bio text */}
          {profile.bio && (
            <p
              className={`text-sm max-w-90 leading-relaxed mt-1 ${
                isPageLight ? "text-zinc-700" : "text-zinc-300"
              }`}
            >
              {profile.bio}
            </p>
          )}

          {/* Social Icons Strip */}
          {profile.socialLinks && profile.socialLinks.length > 0 && (
            surface.socialStyle === "KINETIC_STATIC" ||
            surface.socialStyle === "KINETIC_WAVE" ? (
              <KineticSocialChips
                socials={profile.socialLinks}
                mode={surface.socialStyle}
                accentColor={surface.accentColor}
                isPageLight={isPageLight}
                className="mt-5"
              />
            ) : (
              <div className="flex items-center justify-center flex-wrap gap-3 mt-5">
                {profile.socialLinks.map((social) => (
                  <SocialIcon
                    key={social.id}
                    platform={social.platform}
                    url={social.url}
                    isPageLight={isPageLight}
                  />
                ))}
              </div>
            )
          )}
        </div>

        {/* Links Stack / Desktop Bento Grid / Public Filters */}
        <div className="w-full flex-1 min-w-0">
          <ProWidgetsTopRow
            proWidgets={surface.proWidgets}
            metrics={profile.publicMetrics}
            accentColor={surface.accentColor}
            isPageLight={isPageLight}
          />
          <BentoProfileGrid
            profileId={profile.id}
            username={cleanUsername}
            links={(profile.links || []) as PublicProfileLinkItem[]}
            layoutMode={surface.layoutMode}
            enablePublicFilters={surface.enablePublicFilters}
            btnStyle={btnStyle}
            btnColor={btnColor}
            btnTextColor={btnTextColor}
            btnRadius={btnRadius}
            cardStyle={surface.cardStyle}
            accentColor={surface.accentColor}
            scrollAutoActivate={surface.scrollAutoActivate}
            bgValue={bgValue}
            textColor={textColor}
            isPageLight={isPageLight}
            teaserEnabledEverywhere={surface.proWidgets.teaser.enabledEverywhere}
            teaserTint={surface.proWidgets.teaser.tint}
          />
          <ProWidgetsBottomDock
            proWidgets={surface.proWidgets}
            accentColor={surface.accentColor}
            isPageLight={isPageLight}
          />
        </div>
      </main>

      {/* Minimalistic Carbon Footer (Hidden for Pro & Enterprise creators) */}
      {!profile.removeBranding && (
        <footer
          className={`relative z-10 w-full border-t py-8 px-4 text-center ${
            isPageLight ? "border-black/10" : "border-white/5"
          }`}
        >
          <div
            className={`flex flex-col items-center justify-center gap-2 max-w-120 mx-auto text-xs ${
              isPageLight ? "text-zinc-600" : "text-zinc-500"
            }`}
          >
            <Link
              href="/"
              className={`flex items-center gap-1.5 font-semibold transition-colors ${
                isPageLight
                  ? "text-zinc-800 hover:text-zinc-950"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <span>OneLink</span>
              <span
                className={`text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded ${
                  isPageLight
                    ? "bg-black/8 text-zinc-800"
                    : "bg-white/10 text-zinc-300"
                }`}
              >
                Platform
              </span>
            </Link>
            <p>© 2026 OneLink. Create your free creator page.</p>
          </div>
        </footer>
      )}
    </div>
  );
}

export default function ProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <ProfileContent params={params} />
    </Suspense>
  );
}
