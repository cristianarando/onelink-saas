"use client";

import React from "react";
import { AlertCircle, CheckCircle2, Loader2, User, X } from "lucide-react";

export interface PresetAvatarItem {
  id: string;
  label: string;
  url: string;
}

export interface AppearanceIdentityTabProps {
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  showAvatarPicker: boolean;
  customAvatarInput: string;
  effectiveCheckingUsername: boolean;
  effectiveUsernameStatus: { available: boolean; reason?: string } | null;
  presetAvatars: readonly PresetAvatarItem[];
  onChangeUsername: (next: string) => void;
  onChangeDisplayName: (next: string) => void;
  onChangeBio: (next: string) => void;
  onChangeAvatarUrl: (next: string) => void;
  onToggleAvatarPicker: () => void;
  onCloseAvatarPicker: () => void;
  onChangeCustomAvatarInput: (next: string) => void;
}

export function AppearanceIdentityTab({
  username,
  displayName,
  bio,
  avatarUrl,
  showAvatarPicker,
  customAvatarInput,
  effectiveCheckingUsername,
  effectiveUsernameStatus,
  presetAvatars,
  onChangeUsername,
  onChangeDisplayName,
  onChangeBio,
  onChangeAvatarUrl,
  onToggleAvatarPicker,
  onCloseAvatarPicker,
  onChangeCustomAvatarInput,
}: AppearanceIdentityTabProps) {
  return (
    <section
      id="section-profile"
      className="space-y-4 bg-zinc-900/60 rounded-2xl p-5 sm:p-6 border border-white/5 select-none"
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
        <div className="flex flex-col items-center space-y-2 shrink-0">
          <div
            className="relative group cursor-pointer"
            onClick={onToggleAvatarPicker}
          >
            <div className="w-20 h-20 rounded-full p-0.5 ring-2 ring-white/20 hover:ring-white/50 bg-zinc-900 overflow-hidden transition-all shadow-md">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={
                  avatarUrl?.trim() ||
                  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80"
                }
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
            onClick={onToggleAvatarPicker}
            className="text-[11px] font-mono text-zinc-400 hover:text-white underline cursor-pointer"
          >
            {showAvatarPicker ? "Close Picker" : "Change Avatar"}
          </button>
        </div>

        <div className="flex-1 w-full space-y-3.5">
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
                    effectiveUsernameStatus.available
                      ? "text-emerald-400"
                      : "text-rose-400"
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
            <div
              className={`flex items-center rounded-xl bg-zinc-900 border px-3 py-2 text-xs sm:text-sm transition-all ${
                effectiveUsernameStatus && !effectiveUsernameStatus.available
                  ? "border-rose-500/50 focus-within:border-rose-500"
                  : effectiveUsernameStatus?.available
                    ? "border-emerald-500/50 focus-within:border-emerald-500"
                    : "border-white/10 focus-within:border-zinc-400"
              }`}
            >
              <span className="text-zinc-500 font-mono">onelink.bio/</span>
              <input
                type="text"
                value={username}
                onChange={(e) =>
                  onChangeUsername(
                    e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, "")
                  )
                }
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
              maxLength={100}
              value={displayName}
              onChange={(e) => onChangeDisplayName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-white/10 text-white text-sm focus:outline-none focus:border-zinc-400"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-mono uppercase text-zinc-400">
                Bio / Statement
              </label>
              <span className="text-[10px] font-mono text-zinc-500 tabular-nums">
                {bio.length}/500
              </span>
            </div>
            <textarea
              value={bio}
              maxLength={500}
              onChange={(e) => onChangeBio(e.target.value)}
              rows={3}
              className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-white/10 text-white text-xs sm:text-sm focus:outline-none focus:border-zinc-400"
            />
          </div>
        </div>
      </div>

      {showAvatarPicker && (
        <div className="mt-4 p-4 rounded-xl bg-zinc-950/80 border border-white/10 space-y-3.5 animate-in fade-in duration-150">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-zinc-300 font-semibold uppercase">
              Choose Creator Avatar
            </span>
            <button
              type="button"
              onClick={onCloseAvatarPicker}
              className="text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
            {presetAvatars.map((av) => (
              <button
                key={av.id}
                type="button"
                onClick={() => {
                  onChangeAvatarUrl(av.url);
                  onCloseAvatarPicker();
                }}
                className={`relative p-1 rounded-xl border flex flex-col items-center gap-1 transition-all group cursor-pointer ${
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

          <div className="pt-2 border-t border-white/5 flex gap-2">
            <input
              type="url"
              placeholder="Or paste any custom image URL (https://...)"
              value={customAvatarInput}
              onChange={(e) => onChangeCustomAvatarInput(e.target.value)}
              className="flex-1 px-3 py-1.5 rounded-lg bg-zinc-900 border border-white/10 text-xs text-white focus:outline-none focus:border-zinc-400 font-mono"
            />
            <button
              type="button"
              onClick={() => {
                if (customAvatarInput.trim()) {
                  onChangeAvatarUrl(customAvatarInput.trim());
                  onChangeCustomAvatarInput("");
                  onCloseAvatarPicker();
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
  );
}
