"use client";

import React from "react";
import {
  isSafeContactCtaHref,
  type ProWidgetsConfig,
  type PublicProfileMetrics,
} from "@repo/shared";
import { AudioWidget, willAudioWidgetRender } from "./AudioWidget";
import {
  MetricPresenceTile,
  willMetricTileRender,
} from "./MetricPresenceTile";
import { ContactCtaCard } from "./ContactCtaCard";

export interface ProWidgetsTopRowProps {
  proWidgets: ProWidgetsConfig;
  metrics?: PublicProfileMetrics | null;
  accentColor: string;
  isPageLight?: boolean;
}

export function ProWidgetsTopRow({
  proWidgets,
  metrics,
  accentColor,
  isPageLight = false,
}: ProWidgetsTopRowProps) {
  const showAudio = willAudioWidgetRender(proWidgets.audio);
  const showMetric = willMetricTileRender(proWidgets.metricTile, metrics);

  if (!showAudio && !showMetric) {
    return null;
  }

  const bothVisible = showAudio && showMetric;

  return (
    <div
      className={`w-full mb-5 grid gap-3 ${
        bothVisible ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1"
      }`}
    >
      {showAudio && (
        <AudioWidget
          audio={proWidgets.audio}
          accentColor={accentColor}
          isPageLight={isPageLight}
        />
      )}
      {showMetric && (
        <MetricPresenceTile
          metricTile={proWidgets.metricTile}
          metrics={metrics}
          accentColor={accentColor}
          isPageLight={isPageLight}
        />
      )}
    </div>
  );
}

export interface ProWidgetsBottomDockProps {
  proWidgets: ProWidgetsConfig;
  accentColor: string;
  isPageLight?: boolean;
}

export function ProWidgetsBottomDock({
  proWidgets,
  accentColor,
  isPageLight = false,
}: ProWidgetsBottomDockProps) {
  if (
    !proWidgets.contactCta.enabled ||
    !proWidgets.contactCta.href ||
    !isSafeContactCtaHref(proWidgets.contactCta.href)
  ) {
    return null;
  }

  return (
    <div
      className={
        proWidgets.contactCta.placement === "inline" ? "w-full mb-6" : ""
      }
    >
      <ContactCtaCard
        contactCta={proWidgets.contactCta}
        accentColor={accentColor}
        isPageLight={isPageLight}
      />
    </div>
  );
}
