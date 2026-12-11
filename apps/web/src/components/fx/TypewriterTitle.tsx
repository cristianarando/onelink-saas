"use client";

import React, { useEffect, useState } from "react";
import type { TitleEffect } from "@repo/shared";

export interface TypewriterTitleProps {
  text: string;
  effect?: TitleEffect | string | null;
  accentColor?: string | null;
  as?: "h1" | "h2" | "p" | "span";
  className?: string;
  style?: React.CSSProperties;
}

export function TypewriterTitle({
  text,
  effect = "STATIC",
  accentColor = "#10b981",
  as = "h1",
  className = "",
  style,
}: TypewriterTitleProps) {
  const normalizedEffect = (effect || "STATIC").toUpperCase();
  const safeAccent = accentColor?.trim() || "#10b981";
  const [typedState, setTypedState] = useState<{
    source: string;
    count: number;
  }>(() => ({ source: text, count: text.length }));

  useEffect(() => {
    if (normalizedEffect !== "TYPEWRITER") return;

    const reducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion || text.length === 0) {
      const doneTimer = window.setTimeout(() => {
        setTypedState({ source: text, count: text.length });
      }, 0);
      return () => window.clearTimeout(doneTimer);
    }

    let step = 0;
    let intervalId: number | null = null;
    const startTimer = window.setTimeout(() => {
      setTypedState({ source: text, count: 0 });
      intervalId = window.setInterval(() => {
        step += 1;
        setTypedState({ source: text, count: step });
        if (step >= text.length && intervalId !== null) {
          window.clearInterval(intervalId);
        }
      }, 48);
    }, 30);

    return () => {
      window.clearTimeout(startTimer);
      if (intervalId !== null) window.clearInterval(intervalId);
    };
  }, [text, normalizedEffect]);

  const Tag = as;
  const visibleSlice =
    normalizedEffect === "TYPEWRITER" && typedState.source === text
      ? text.slice(0, typedState.count)
      : text;

  const fxClass =
    normalizedEffect === "GLOW"
      ? "ol-title-glow"
      : normalizedEffect === "SHIMMER"
        ? "ol-title-shimmer"
        : "";

  const titleBaseColor =
    typeof style?.color === "string" && style.color.trim()
      ? style.color.trim()
      : "#fafafa";

  const mergedStyle = {
    ...style,
    "--ol-accent": safeAccent,
    "--ol-title-color": titleBaseColor,
  } as React.CSSProperties;

  if (normalizedEffect === "TYPEWRITER") {
    return (
      <Tag aria-label={text} className={className} style={mergedStyle}>
        <span className="sr-only">{text}</span>
        <span aria-hidden="true" className="inline-flex items-baseline justify-center">
          <span>{visibleSlice}</span>
          <span
            className="ol-cursor-blink ml-0.5 inline-block h-[0.9em] w-[2px] translate-y-[0.08em]"
            style={{ backgroundColor: safeAccent }}
            aria-hidden="true"
          />
        </span>
      </Tag>
    );
  }

  return (
    <Tag className={`${fxClass} ${className}`} style={mergedStyle}>
      {text}
    </Tag>
  );
}
