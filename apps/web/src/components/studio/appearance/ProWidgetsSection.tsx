"use client";

import React from "react";
import {
  Activity,
  CalendarCheck,
  EyeOff,
  Music2,
  Sparkles,
} from "lucide-react";
import {
  GITHUB_WIDGET_TARGET_REGEX,
  isSafeContactCtaHref,
  type ContactCtaPreset,
  type ProWidgetsConfig,
  type TeaserTint,
} from "@repo/shared";

export interface ProWidgetsSectionProps {
  value: ProWidgetsConfig;
  isProOrHigher: boolean;
  accentColor: string;
  onChange: (next: ProWidgetsConfig) => void;
}

const TEASER_TINTS: Array<{
  id: TeaserTint;
  label: string;
  swatch: string;
}> = [
  { id: "accent", label: "Accent", swatch: "currentAccent" },
  { id: "ember", label: "Ember", swatch: "#f97316" },
  { id: "crimson", label: "Crimson", swatch: "#e11d48" },
  { id: "cyan", label: "Cyan", swatch: "#06b6d4" },
  { id: "emerald", label: "Emerald", swatch: "#10b981" },
  { id: "neutral", label: "Neutral", swatch: "#71717a" },
];

const CTA_PRESETS: Array<{
  id: ContactCtaPreset;
  label: string;
  defaultHeadline: string;
  defaultButton: string;
  placeholderHref: string;
}> = [
  {
    id: "calcom",
    label: "Cal.com",
    defaultHeadline: "Book a 1:1 discovery call",
    defaultButton: "Schedule Call",
    placeholderHref: "https://cal.com/your-handle/30min",
  },
  {
    id: "calendly",
    label: "Calendly",
    defaultHeadline: "Reserve a session on Calendly",
    defaultButton: "Pick a Slot",
    placeholderHref: "https://calendly.com/your-handle/intro",
  },
  {
    id: "whatsapp",
    label: "WhatsApp",
    defaultHeadline: "Message me directly on WhatsApp",
    defaultButton: "Chat Now",
    placeholderHref: "https://wa.me/15551234567",
  },
  {
    id: "telegram",
    label: "Telegram",
    defaultHeadline: "Ping me on Telegram",
    defaultButton: "Open Telegram",
    placeholderHref: "https://t.me/yourhandle",
  },
  {
    id: "email",
    label: "Email",
    defaultHeadline: "Send a direct project inquiry",
    defaultButton: "Email Me",
    placeholderHref: "mailto:hello@yourdomain.com",
  },
  {
    id: "custom",
    label: "Custom",
    defaultHeadline: "Work with me",
    defaultButton: "Get Started",
    placeholderHref: "https://yourdomain.com/contact",
  },
];

function StatusPill({ active }: { active: boolean }) {
  return (
    <span
      className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold shrink-0 ${
        active
          ? "bg-emerald-500 text-zinc-950"
          : "bg-zinc-800 text-zinc-400"
      }`}
    >
      {active ? "ON" : "OFF"}
    </span>
  );
}

export function ProWidgetsSection({
  value,
  isProOrHigher,
  accentColor,
  onChange,
}: ProWidgetsSectionProps) {
  const ghTargetTrimmed = value.metricTile.githubTarget?.trim() || "";
  const ghInvalid =
    Boolean(ghTargetTrimmed) &&
    !GITHUB_WIDGET_TARGET_REGEX.test(ghTargetTrimmed);

  const ctaHrefTrimmed = value.contactCta.href?.trim() || "";
  const ctaHrefInvalid =
    Boolean(ctaHrefTrimmed) && !isSafeContactCtaHref(ctaHrefTrimmed);

  const activePresetMeta =
    CTA_PRESETS.find((p) => p.id === value.contactCta.preset) ||
    CTA_PRESETS[0]!;

  return (
    <section
      id="section-widgets"
      className="tactile-card rounded-2xl border border-white/10 bg-zinc-900/50 p-5 space-y-5 scroll-mt-24"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-white flex items-center space-x-2">
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <span>Pro Widgets Suite</span>
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Modular Audio, Live Metrics &amp; Presence, Blurred Gated Teasers, and Booking CTAs
          </p>
        </div>
        {!isProOrHigher && (
          <span className="px-2 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/30 text-amber-300 text-[10px] font-mono font-semibold shrink-0">
            PRO ($2/mo)
          </span>
        )}
      </div>

      {/* 1. Ambient Audio / Now Playing */}
      <div className="rounded-xl border border-white/10 bg-zinc-950/60 p-4 space-y-3">
        <button
          type="button"
          onClick={() =>
            onChange({
              ...value,
              audio: { ...value.audio, enabled: !value.audio.enabled },
            })
          }
          className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Music2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white">
                Ambient Audio / Now Playing
              </p>
              <p className="text-[11px] text-zinc-400">
                Direct audio waveform scrubber or opt-in Spotify / SoundCloud facade (never autoplays)
              </p>
            </div>
          </div>
          <StatusPill active={value.audio.enabled} />
        </button>

        {value.audio.enabled && (
          <div className="pt-2 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-mono text-zinc-400 mb-1">
                Track Title
              </label>
              <input
                type="text"
                maxLength={80}
                value={value.audio.title}
                onChange={(e) =>
                  onChange({
                    ...value,
                    audio: { ...value.audio, title: e.target.value },
                  })
                }
                placeholder="Ambient Focus Mix"
                className="w-full px-3 py-1.5 rounded-lg bg-zinc-900 border border-white/10 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono text-zinc-400 mb-1">
                Artist / Subtitle
              </label>
              <input
                type="text"
                maxLength={80}
                value={value.audio.artist ?? ""}
                onChange={(e) =>
                  onChange({
                    ...value,
                    audio: {
                      ...value.audio,
                      artist: e.target.value || null,
                    },
                  })
                }
                placeholder="Artist or playlist subtitle"
                className="w-full px-3 py-1.5 rounded-lg bg-zinc-900 border border-white/10 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-mono text-zinc-400 mb-1">
                Audio / Spotify / SoundCloud URL
              </label>
              <input
                type="url"
                maxLength={500}
                value={value.audio.sourceUrl ?? ""}
                onChange={(e) =>
                  onChange({
                    ...value,
                    audio: {
                      ...value.audio,
                      sourceUrl: e.target.value || null,
                    },
                  })
                }
                placeholder="https://example.com/track.mp3 or https://open.spotify.com/track/..."
                className="w-full px-3 py-1.5 rounded-lg bg-zinc-900 border border-white/10 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-mono text-zinc-400 mb-1">
                Cover Artwork URL (optional)
              </label>
              <input
                type="url"
                maxLength={500}
                value={value.audio.coverUrl ?? ""}
                onChange={(e) =>
                  onChange({
                    ...value,
                    audio: {
                      ...value.audio,
                      coverUrl: e.target.value || null,
                    },
                  })
                }
                placeholder="https://images.unsplash.com/..."
                className="w-full px-3 py-1.5 rounded-lg bg-zinc-900 border border-white/10 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        )}
      </div>

      {/* 2. Live Metric & Presence Tile */}
      <div className="rounded-xl border border-white/10 bg-zinc-950/60 p-4 space-y-3">
        <button
          type="button"
          onClick={() =>
            onChange({
              ...value,
              metricTile: {
                ...value.metricTile,
                enabled: !value.metricTile.enabled,
              },
            })
          }
          className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Activity className="w-4 h-4 text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white">
                Live Metric &amp; Presence Tile
              </p>
              <p className="text-[11px] text-zinc-400">
                Real-time click sparkline, availability badge, custom KPI, and optional GitHub stats
              </p>
            </div>
          </div>
          <StatusPill active={value.metricTile.enabled} />
        </button>

        {value.metricTile.enabled && (
          <div className="pt-2 border-t border-white/10 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...value,
                    metricTile: {
                      ...value.metricTile,
                      showPresence: !value.metricTile.showPresence,
                    },
                  })
                }
                className={`p-2.5 rounded-lg border text-left flex items-center justify-between gap-2 cursor-pointer ${
                  value.metricTile.showPresence
                    ? "bg-zinc-900 border-white/30 text-white"
                    : "bg-zinc-950 border-white/10 text-zinc-400"
                }`}
              >
                <span className="text-xs font-medium">Presence Badge</span>
                <StatusPill active={value.metricTile.showPresence} />
              </button>

              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...value,
                    metricTile: {
                      ...value.metricTile,
                      showLiveStats: !value.metricTile.showLiveStats,
                    },
                  })
                }
                className={`p-2.5 rounded-lg border text-left flex items-center justify-between gap-2 cursor-pointer ${
                  value.metricTile.showLiveStats
                    ? "bg-zinc-900 border-white/30 text-white"
                    : "bg-zinc-950 border-white/10 text-zinc-400"
                }`}
              >
                <span className="text-xs font-medium">7d Click Sparkline</span>
                <StatusPill active={value.metricTile.showLiveStats} />
              </button>
            </div>

            {value.metricTile.showPresence && (
              <div>
                <label className="block text-[11px] font-mono text-zinc-400 mb-1">
                  Availability Status Text
                </label>
                <input
                  type="text"
                  maxLength={64}
                  value={value.metricTile.presenceText ?? ""}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      metricTile: {
                        ...value.metricTile,
                        presenceText: e.target.value || null,
                      },
                    })
                  }
                  placeholder="Available for Q4 advisory & systems builds"
                  className="w-full px-3 py-1.5 rounded-lg bg-zinc-900 border border-white/10 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] font-mono text-zinc-400 mb-1">
                  Custom KPI Label
                </label>
                <input
                  type="text"
                  maxLength={48}
                  value={value.metricTile.customLabel ?? ""}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      metricTile: {
                        ...value.metricTile,
                        customLabel: e.target.value || null,
                      },
                    })
                  }
                  placeholder="Shipped"
                  className="w-full px-3 py-1.5 rounded-lg bg-zinc-900 border border-white/10 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono text-zinc-400 mb-1">
                  KPI Value
                </label>
                <input
                  type="text"
                  maxLength={32}
                  value={value.metricTile.customValue ?? ""}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      metricTile: {
                        ...value.metricTile,
                        customValue: e.target.value || null,
                      },
                    })
                  }
                  placeholder="14+ Systems"
                  className="w-full px-3 py-1.5 rounded-lg bg-zinc-900 border border-white/10 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono text-zinc-400 mb-1">
                  Delta Chip
                </label>
                <input
                  type="text"
                  maxLength={32}
                  value={value.metricTile.customDelta ?? ""}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      metricTile: {
                        ...value.metricTile,
                        customDelta: e.target.value || null,
                      },
                    })
                  }
                  placeholder="+3 mo"
                  className="w-full px-3 py-1.5 rounded-lg bg-zinc-900 border border-white/10 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-mono text-zinc-400 mb-1">
                GitHub User or Repository (optional)
              </label>
              <input
                type="text"
                maxLength={140}
                value={value.metricTile.githubTarget ?? ""}
                onChange={(e) =>
                  onChange({
                    ...value,
                    metricTile: {
                      ...value.metricTile,
                      githubTarget: e.target.value || null,
                    },
                  })
                }
                placeholder="owner/repo or username"
                className={`w-full px-3 py-1.5 rounded-lg bg-zinc-900 border text-xs text-white focus:outline-none ${
                  ghInvalid
                    ? "border-rose-500"
                    : "border-white/10 focus:border-emerald-500"
                }`}
              />
              {ghInvalid && (
                <p className="text-[11px] text-rose-400 mt-1">
                  Use a GitHub username (e.g. octocat) or owner/repo format.
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 3. Multi-Tint Blurred Gated Teasers */}
      <div className="rounded-xl border border-white/10 bg-zinc-950/60 p-4 space-y-3">
        <button
          type="button"
          onClick={() =>
            onChange({
              ...value,
              teaser: {
                ...value.teaser,
                enabledEverywhere: !value.teaser.enabledEverywhere,
              },
            })
          }
          className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <EyeOff className="w-4 h-4 text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white">
                Universal Blurred Gated Teaser Cards
              </p>
              <p className="text-[11px] text-zinc-400">
                Render frosted blurred teaser backdrops on PIN &amp; 18+ links across Classic, Bento &amp; List layouts
              </p>
            </div>
          </div>
          <StatusPill active={value.teaser.enabledEverywhere} />
        </button>

        <div className="pt-2 border-t border-white/10">
          <p className="text-[11px] font-mono text-zinc-400 mb-2">
            Teaser Backdrop Tint
          </p>
          <div className="flex flex-wrap gap-2">
            {TEASER_TINTS.map((tint) => {
              const active = value.teaser.tint === tint.id;
              const chipHex =
                tint.swatch === "currentAccent" ? accentColor : tint.swatch;
              return (
                <button
                  key={tint.id}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...value,
                      teaser: { ...value.teaser, tint: tint.id },
                    })
                  }
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition cursor-pointer ${
                    active
                      ? "bg-white text-zinc-950 border-white shadow-sm"
                      : "bg-zinc-900 border-white/10 text-zinc-300 hover:border-zinc-500"
                  }`}
                >
                  <span
                    style={{ backgroundColor: chipHex }}
                    className="w-3 h-3 rounded-full border border-white/25 shrink-0"
                  />
                  <span>{tint.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 4. Contact & Booking CTA Card */}
      <div className="rounded-xl border border-white/10 bg-zinc-950/60 p-4 space-y-3">
        <button
          type="button"
          onClick={() =>
            onChange({
              ...value,
              contactCta: {
                ...value.contactCta,
                enabled: !value.contactCta.enabled,
              },
            })
          }
          className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <CalendarCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white">
                Contact &amp; Booking CTA Card
              </p>
              <p className="text-[11px] text-zinc-400">
                Conversion card or dismissible floating dock for Cal.com, Calendly, WhatsApp, Telegram, or Email
              </p>
            </div>
          </div>
          <StatusPill active={value.contactCta.enabled} />
        </button>

        {value.contactCta.enabled && (
          <div className="pt-2 border-t border-white/10 space-y-3">
            <div>
              <p className="text-[11px] font-mono text-zinc-400 mb-2">
                Platform Preset
              </p>
              <div className="flex flex-wrap gap-1.5">
                {CTA_PRESETS.map((preset) => {
                  const active = value.contactCta.preset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...value,
                          contactCta: {
                            ...value.contactCta,
                            preset: preset.id,
                            headline: preset.defaultHeadline,
                            buttonLabel: preset.defaultButton,
                          },
                        })
                      }
                      className={`px-2.5 py-1 rounded-lg border text-xs font-medium transition cursor-pointer ${
                        active
                          ? "bg-white text-zinc-950 border-white shadow-sm"
                          : "bg-zinc-900 border-white/10 text-zinc-300 hover:border-zinc-500"
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-mono text-zinc-400 mb-1">
                  Headline
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={value.contactCta.headline}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      contactCta: {
                        ...value.contactCta,
                        headline: e.target.value,
                      },
                    })
                  }
                  placeholder={activePresetMeta.defaultHeadline}
                  className="w-full px-3 py-1.5 rounded-lg bg-zinc-900 border border-white/10 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono text-zinc-400 mb-1">
                  Button Label
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={value.contactCta.buttonLabel}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      contactCta: {
                        ...value.contactCta,
                        buttonLabel: e.target.value,
                      },
                    })
                  }
                  placeholder={activePresetMeta.defaultButton}
                  className="w-full px-3 py-1.5 rounded-lg bg-zinc-900 border border-white/10 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-mono text-zinc-400 mb-1">
                  Sublabel (optional)
                </label>
                <input
                  type="text"
                  maxLength={140}
                  value={value.contactCta.sublabel ?? ""}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      contactCta: {
                        ...value.contactCta,
                        sublabel: e.target.value || null,
                      },
                    })
                  }
                  placeholder="30-minute technical & architecture scoping"
                  className="w-full px-3 py-1.5 rounded-lg bg-zinc-900 border border-white/10 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-mono text-zinc-400 mb-1">
                  Destination URL (https://, mailto:, or /path)
                </label>
                <input
                  type="text"
                  maxLength={500}
                  value={value.contactCta.href ?? ""}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      contactCta: {
                        ...value.contactCta,
                        href: e.target.value || null,
                      },
                    })
                  }
                  placeholder={activePresetMeta.placeholderHref}
                  className={`w-full px-3 py-1.5 rounded-lg bg-zinc-900 border text-xs text-white focus:outline-none ${
                    ctaHrefInvalid
                      ? "border-rose-500"
                      : "border-white/10 focus:border-emerald-500"
                  }`}
                />
                {ctaHrefInvalid && (
                  <p className="text-[11px] text-rose-400 mt-1">
                    Must start with https://, http://, mailto:, or a relative /path.
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="p-2.5 rounded-lg border border-white/10 bg-zinc-900 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-zinc-200">
                  Placement
                </span>
                <div className="inline-flex rounded-lg bg-zinc-950 p-0.5 border border-white/10">
                  {(["inline", "floating"] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...value,
                          contactCta: {
                            ...value.contactCta,
                            placement: mode,
                          },
                        })
                      }
                      className={`px-2 py-0.5 rounded text-[11px] font-medium capitalize cursor-pointer ${
                        value.contactCta.placement === mode
                          ? "bg-white text-zinc-950"
                          : "text-zinc-400 hover:text-white"
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...value,
                    contactCta: {
                      ...value.contactCta,
                      pulseGlow: !value.contactCta.pulseGlow,
                    },
                  })
                }
                className={`p-2.5 rounded-lg border text-left flex items-center justify-between gap-2 cursor-pointer ${
                  value.contactCta.pulseGlow
                    ? "bg-zinc-900 border-white/30 text-white"
                    : "bg-zinc-950 border-white/10 text-zinc-400"
                }`}
              >
                <span className="text-xs font-medium">Accent Glow Aura</span>
                <StatusPill active={value.contactCta.pulseGlow} />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
