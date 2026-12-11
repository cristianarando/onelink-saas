"use client";

import React, { useState } from "react";

export function normalizeHex6(color?: string | null, fallback = "#10b981"): string {
  const raw = color?.trim() || "";
  if (/^#[0-9a-fA-F]{6}$/.test(raw)) return raw.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(raw)) {
    const [, a, b, c] = raw;
    return `#${a}${a}${b}${b}${c}${c}`.toLowerCase();
  }
  return fallback.toLowerCase();
}

export interface ColorControlFieldProps {
  label: string;
  hint?: string;
  value: string;
  fallbackHex?: string;
  swatches?: readonly string[];
  quickToggles?: ReadonlyArray<{ label: string; value: string }>;
  onChange: (nextHex: string) => void;
}

export function ColorControlField({
  label,
  hint,
  value,
  fallbackHex = "#10b981",
  swatches,
  quickToggles,
  onChange,
}: ColorControlFieldProps) {
  const [draft, setDraft] = useState<{ base: string; text: string } | null>(null);
  const safeHex = normalizeHex6(value, fallbackHex);
  const inputValue = draft && draft.base === value ? draft.text : safeHex;

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value;
    setDraft({ base: value, text: next });
    const trimmed = next.trim();
    const withHash = trimmed.startsWith("#") ? trimmed : `#${trimmed}`;
    if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(withHash)) {
      const normalized = normalizeHex6(withHash, fallbackHex);
      setDraft({ base: normalized, text: normalized });
      onChange(normalized);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-mono uppercase text-zinc-400">
          {label}
        </label>
        {hint && (
          <span className="text-[10px] font-mono text-zinc-500 truncate">
            {hint}
          </span>
        )}
      </div>

      {quickToggles && quickToggles.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {quickToggles.map((qt) => {
            const active = safeHex === qt.value.toLowerCase();
            return (
              <button
                key={qt.label}
                type="button"
                onClick={() => {
                  setDraft(null);
                  onChange(qt.value.toLowerCase());
                }}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition cursor-pointer ${
                  active
                    ? "bg-white text-zinc-950 border-white font-semibold"
                    : "bg-zinc-950 text-zinc-300 border-white/10 hover:border-white/25"
                }`}
              >
                {qt.label}
              </button>
            );
          })}
        </div>
      )}

      {swatches && swatches.length > 0 && (
        <div className="flex items-center flex-wrap gap-1.5">
          {swatches.map((swatch) => {
            const active = safeHex === swatch.toLowerCase();
            return (
              <button
                key={swatch}
                type="button"
                onClick={() => {
                  setDraft(null);
                  onChange(swatch.toLowerCase());
                }}
                style={{ backgroundColor: swatch }}
                title={swatch}
                aria-label={`Select color ${swatch}`}
                className={`w-6 h-6 rounded-full border transition-transform cursor-pointer ${
                  active
                    ? "ring-2 ring-white scale-110 border-zinc-950"
                    : "border-white/20 hover:scale-105"
                }`}
              />
            );
          })}
        </div>
      )}

      <div className="flex items-center gap-2">
        <input
          type="color"
          value={safeHex}
          onChange={(e) => {
            setDraft(null);
            onChange(e.target.value.toLowerCase());
          }}
          aria-label={`${label} color picker`}
          className="w-8 h-8 rounded-lg bg-transparent cursor-pointer border border-white/10 shrink-0"
        />
        <input
          type="text"
          value={inputValue}
          maxLength={9}
          spellCheck={false}
          onChange={handleTextChange}
          onBlur={() => setDraft(null)}
          placeholder={fallbackHex}
          aria-label={`${label} hex value`}
          className="w-28 px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-white/10 text-xs font-mono uppercase text-white focus:outline-none focus:border-white/35"
        />
      </div>
    </div>
  );
}
