"use client";

import React, { useState } from "react";
import {
  ArrowUpRight,
  Calendar,
  CalendarClock,
  Mail,
  MessageCircle,
  Send,
  X,
} from "lucide-react";
import {
  isSafeContactCtaHref,
  type ContactCtaPreset,
  type ProWidgetsConfig,
} from "@repo/shared";
import { hexToRgba, suggestAccessibleTextColor } from "@/lib/theme-engine";

export interface ContactCtaCardProps {
  contactCta: ProWidgetsConfig["contactCta"];
  accentColor: string;
  isPageLight?: boolean;
  previewMode?: boolean;
  compact?: boolean;
}

const PRESET_META: Record<
  ContactCtaPreset,
  {
    badge: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  whatsapp: { badge: "WhatsApp", Icon: MessageCircle },
  calcom: { badge: "Cal.com", Icon: Calendar },
  calendly: { badge: "Calendly", Icon: CalendarClock },
  telegram: { badge: "Telegram", Icon: Send },
  email: { badge: "Email", Icon: Mail },
  custom: { badge: "Contact", Icon: ArrowUpRight },
};

export function ContactCtaCard({
  contactCta,
  accentColor,
  isPageLight = false,
  previewMode = false,
  compact = false,
}: ContactCtaCardProps) {
  const [dismissed, setDismissed] = useState(false);

  const safeHref =
    contactCta.href && isSafeContactCtaHref(contactCta.href)
      ? contactCta.href.trim()
      : null;

  if (!contactCta.enabled) return null;
  if (!safeHref && !previewMode) return null;

  const isFloating = contactCta.placement === "floating" && !previewMode;
  if (isFloating && dismissed) return null;

  const accent = accentColor?.trim() || "#10b981";
  const buttonText = suggestAccessibleTextColor(
    accent,
    isPageLight ? "#ffffff" : "#09090b"
  );
  const presetInfo =
    PRESET_META[contactCta.preset] || PRESET_META.custom;
  const PresetIcon = presetInfo.Icon;

  const surfaceBg = isPageLight
    ? "rgba(255, 255, 255, 0.9)"
    : "rgba(9, 9, 11, 0.86)";
  const surfaceBorder = hexToRgba(accent, 0.35) || "rgba(16, 185, 129, 0.35)";
  const auraGlow = hexToRgba(accent, 0.24) || "rgba(16, 185, 129, 0.24)";

  const headline = contactCta.headline?.trim() || "Book a 1:1 discovery call";
  const buttonLabel = contactCta.buttonLabel?.trim() || "Schedule Call";

  const isExternalHttp =
    safeHref?.startsWith("http://") || safeHref?.startsWith("https://");

  const cardBody = (
    <div
      style={{
        backgroundColor: surfaceBg,
        borderColor: surfaceBorder,
        boxShadow: contactCta.pulseGlow
          ? `0 12px 34px -10px ${auraGlow}`
          : undefined,
      }}
      className={`relative overflow-hidden rounded-2xl border backdrop-blur-md transition ${
        compact ? "p-3" : "p-4"
      }`}
    >
      {contactCta.pulseGlow && (
        <div
          aria-hidden="true"
          style={{
            backgroundImage: `radial-gradient(circle at 85% 50%, ${auraGlow}, transparent 65%)`,
          }}
          className="pointer-events-none absolute inset-0 opacity-85"
        />
      )}

      <div className="relative z-10 flex items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div
            style={{
              backgroundColor:
                hexToRgba(accent, 0.16) || "rgba(16, 185, 129, 0.16)",
              color: accent,
            }}
            className="shrink-0 w-9 h-9 rounded-xl flex items-center justify-center border border-white/10 mt-0.5"
          >
            <PresetIcon className="w-4 h-4" />
          </div>

          <div className="min-w-0">
            <span
              className={`inline-block text-[10px] font-mono uppercase tracking-wider font-semibold ${
                isPageLight ? "text-zinc-500" : "text-zinc-400"
              }`}
            >
              {presetInfo.badge}
            </span>
            <p
              className={`text-sm font-semibold leading-snug truncate ${
                isPageLight ? "text-zinc-950" : "text-white"
              }`}
            >
              {headline}
            </p>
            {contactCta.sublabel?.trim() && (
              <p
                className={`text-xs truncate mt-0.5 ${
                  isPageLight ? "text-zinc-600" : "text-zinc-400"
                }`}
              >
                {contactCta.sublabel.trim()}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {safeHref ? (
            <a
              href={safeHref}
              target={isExternalHttp ? "_blank" : undefined}
              rel={isExternalHttp ? "noopener noreferrer" : undefined}
              style={{ backgroundColor: accent, color: buttonText }}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold shadow-sm transition hover:brightness-110"
            >
              <span>{buttonLabel}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          ) : (
            <span
              style={{ backgroundColor: accent, color: buttonText }}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold opacity-65"
            >
              <span>{buttonLabel}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          )}

          {isFloating && (
            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label="Dismiss booking widget"
              className={`w-7 h-7 rounded-lg flex items-center justify-center transition cursor-pointer ${
                isPageLight
                  ? "text-zinc-500 hover:bg-black/10 hover:text-zinc-900"
                  : "text-zinc-400 hover:bg-white/10 hover:text-white"
              }`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  if (isFloating) {
    return (
      <aside
        aria-label="Booking and contact shortcut"
        className="fixed bottom-4 right-4 z-40 w-[calc(100vw-2rem)] max-w-sm"
      >
        {cardBody}
      </aside>
    );
  }

  return (
    <section aria-label="Booking and contact card" className="w-full">
      {cardBody}
    </section>
  );
}
