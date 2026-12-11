"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  ExternalLink,
  Music2,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  parseAudioWidgetSource,
  type ProWidgetsConfig,
} from "@repo/shared";
import { hexToRgba, suggestAccessibleTextColor } from "@/lib/theme-engine";

export interface AudioWidgetProps {
  audio: ProWidgetsConfig["audio"];
  accentColor: string;
  isPageLight?: boolean;
  compact?: boolean;
}

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const whole = Math.floor(sec);
  const mins = Math.floor(whole / 60);
  const secs = whole % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function willAudioWidgetRender(
  audio?: ProWidgetsConfig["audio"] | null
): boolean {
  if (!audio?.enabled) return false;
  return Boolean(parseAudioWidgetSource(audio.sourceUrl));
}

export function AudioWidget({
  audio,
  accentColor,
  isPageLight = false,
  compact = false,
}: AudioWidgetProps) {
  const pathname = usePathname();
  const parsed = useMemo(
    () => parseAudioWidgetSource(audio.sourceUrl),
    [audio.sourceUrl]
  );

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const lastPathnameRef = useRef<string | null>(pathname);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioFailed, setAudioFailed] = useState(false);
  const [embedLoaded, setEmbedLoaded] = useState(false);

  useEffect(() => {
    const stopAudioPlayback = () => {
      const audioEl = audioRef.current;
      if (audioEl && !audioEl.paused) {
        audioEl.pause();
      }
      const frame = iframeRef.current;
      if (frame) {
        try {
          frame.src = "about:blank";
        } catch {
          // Ignore iframe teardown errors
        }
      }
    };

    if (lastPathnameRef.current !== pathname) {
      lastPathnameRef.current = pathname;
      stopAudioPlayback();
      const resetTimer = window.setTimeout(() => {
        setIsPlaying(false);
        setEmbedLoaded(false);
      }, 0);
      return () => {
        window.clearTimeout(resetTimer);
        stopAudioPlayback();
      };
    }

    return () => {
      stopAudioPlayback();
    };
  }, [pathname]);

  if (!audio.enabled || !parsed) {
    return null;
  }

  const accent = accentColor?.trim() || "#10b981";
  const buttonText = suggestAccessibleTextColor(
    accent,
    isPageLight ? "#ffffff" : "#09090b"
  );
  const surfaceBg = isPageLight
    ? "rgba(255, 255, 255, 0.78)"
    : "rgba(9, 9, 11, 0.62)";
  const surfaceBorder = isPageLight
    ? "rgba(15, 23, 42, 0.14)"
    : "rgba(255, 255, 255, 0.14)";
  const accentGlow = hexToRgba(accent, 0.16) || "rgba(16, 185, 129, 0.16)";

  const titleText = audio.title?.trim() || "Ambient Focus Mix";
  const artistText =
    audio.artist?.trim() ||
    (parsed.kind === "direct-audio" ? parsed.format : parsed.label);

  const handleTogglePlay = async () => {
    const el = audioRef.current;
    if (!el || audioFailed) return;
    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
      return;
    }
    try {
      await el.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  };

  const handleToggleMute = () => {
    const el = audioRef.current;
    if (!el) return;
    el.muted = !el.muted;
    setIsMuted(el.muted);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = Number(e.target.value);
    const el = audioRef.current;
    if (!el || !Number.isFinite(next)) return;
    el.currentTime = next;
    setCurrentTime(next);
  };

  return (
    <section
      aria-label="Audio widget"
      style={{
        backgroundColor: surfaceBg,
        borderColor: surfaceBorder,
        backgroundImage: `radial-gradient(circle at 12% 15%, ${accentGlow}, transparent 58%)`,
      }}
      className={`rounded-2xl border backdrop-blur-md shadow-sm ${
        compact ? "p-3" : "p-4"
      }`}
    >
      <div className="flex items-center gap-3">
        {audio.coverUrl ? (
          <div className="relative shrink-0 w-11 h-11 rounded-xl overflow-hidden border border-white/15 bg-black/20">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={audio.coverUrl}
              alt={titleText}
              className="w-full h-full object-cover"
            />
          </div>
        ) : (
          <div
            style={{
              backgroundColor: hexToRgba(accent, 0.18) || "rgba(16,185,129,0.18)",
              color: accent,
            }}
            className="shrink-0 w-11 h-11 rounded-xl flex items-center justify-center border border-white/10"
          >
            <Music2 className="w-5 h-5" />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span
              className={`text-[10px] font-mono uppercase tracking-wider font-semibold ${
                isPageLight ? "text-zinc-500" : "text-zinc-400"
              }`}
            >
              {parsed.kind === "direct-audio" ? "Audio Track" : parsed.label}
            </span>
            <div
              aria-hidden="true"
              className="flex items-end gap-[2px] h-3"
            >
              {[0.55, 0.95, 0.7, 1, 0.6].map((scale, idx) => (
                <span
                  key={idx}
                  style={{
                    backgroundColor: accent,
                    height: isPlaying ? `${Math.round(scale * 12)}px` : "3px",
                  }}
                  className={`w-[2.5px] rounded-full transition-all duration-300 motion-reduce:transition-none ${
                    isPlaying ? "animate-pulse motion-reduce:animate-none" : "opacity-55"
                  }`}
                />
              ))}
            </div>
          </div>

          <p
            className={`text-sm font-semibold truncate ${
              isPageLight ? "text-zinc-900" : "text-white"
            }`}
          >
            {titleText}
          </p>
          <p
            className={`text-xs truncate ${
              isPageLight ? "text-zinc-600" : "text-zinc-400"
            }`}
          >
            {artistText}
          </p>
        </div>

        {parsed.kind === "direct-audio" ? (
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={isMuted ? "Unmute audio" : "Mute audio"}
              className={`w-8 h-8 rounded-lg flex items-center justify-center border transition cursor-pointer ${
                isPageLight
                  ? "border-black/10 text-zinc-700 hover:bg-black/5"
                  : "border-white/10 text-zinc-300 hover:bg-white/10"
              }`}
            >
              {isMuted ? (
                <VolumeX className="w-3.5 h-3.5" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={handleTogglePlay}
              disabled={audioFailed}
              aria-label={isPlaying ? "Pause audio" : "Play audio"}
              style={{ backgroundColor: accent, color: buttonText }}
              className="w-9 h-9 rounded-xl flex items-center justify-center shadow-sm transition hover:brightness-110 disabled:opacity-50 cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4 ml-0.5" />
              )}
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 shrink-0">
            <a
              href={parsed.originalUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${titleText} on ${parsed.label}`}
              className={`w-8 h-8 rounded-lg flex items-center justify-center border transition ${
                isPageLight
                  ? "border-black/10 text-zinc-700 hover:bg-black/5"
                  : "border-white/10 text-zinc-300 hover:bg-white/10"
              }`}
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={() => setEmbedLoaded((prev) => !prev)}
              style={{ backgroundColor: accent, color: buttonText }}
              className="px-2.5 h-8 rounded-lg text-[11px] font-bold tracking-wide inline-flex items-center gap-1 shadow-sm transition hover:brightness-110 cursor-pointer"
            >
              <Play className="w-3 h-3" />
              <span>{embedLoaded ? "Hide" : "Load"}</span>
            </button>
          </div>
        )}
      </div>

      {parsed.kind === "direct-audio" && (
        <div className="mt-2.5">
          <audio
            ref={audioRef}
            src={parsed.audioUrl}
            preload="none"
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            onLoadedMetadata={(e) =>
              setDuration(e.currentTarget.duration || 0)
            }
            onEnded={() => setIsPlaying(false)}
            onError={() => {
              setAudioFailed(true);
              setIsPlaying(false);
            }}
          />
          <div className="flex items-center gap-2">
            <span
              className={`text-[10px] font-mono tabular-nums shrink-0 ${
                isPageLight ? "text-zinc-600" : "text-zinc-400"
              }`}
            >
              {formatSeconds(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={duration > 0 ? duration : 100}
              step={1}
              value={duration > 0 ? Math.min(currentTime, duration) : 0}
              onChange={handleSeek}
              disabled={duration <= 0 || audioFailed}
              aria-label="Audio progress"
              style={{ accentColor: accent }}
              className="w-full h-1.5 rounded-lg cursor-pointer"
            />
            <span
              className={`text-[10px] font-mono tabular-nums shrink-0 ${
                isPageLight ? "text-zinc-600" : "text-zinc-400"
              }`}
            >
              {audioFailed ? "Error" : formatSeconds(duration)}
            </span>
          </div>
        </div>
      )}

      {(parsed.kind === "spotify" || parsed.kind === "soundcloud") &&
        embedLoaded && (
          <div className="mt-3 overflow-hidden rounded-xl border border-white/10">
            <iframe
              ref={iframeRef}
              title={`${titleText} (${parsed.label})`}
              src={parsed.embedUrl}
              loading="lazy"
              height={parsed.kind === "spotify" ? 152 : 166}
              className="w-full border-0"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            />
          </div>
        )}
    </section>
  );
}
