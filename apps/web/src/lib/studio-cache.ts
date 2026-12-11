"use client";

import type { ProWidgetsConfig } from "@repo/shared";
import type { StudioLinkItem } from "@/components/studio/LinkCard";
import type { PhonePreviewTheme } from "@/components/studio/PhonePreview";
import type {
  BillingSubscription,
  SocialLinkItem,
} from "@/lib/api-client";

export interface StudioWorkspaceSnapshot {
  profileId?: string;
  username?: string;
  displayName?: string;
  bio?: string;
  avatarUrl?: string;
  theme?: PhonePreviewTheme | null;
  links?: StudioLinkItem[];
  socialLinks?: SocialLinkItem[];
  subscription?: BillingSubscription | null;
  proWidgets?: ProWidgetsConfig;
  selectedThemeId?: string;
  isCustomMode?: boolean;
  titleWeight?: "font-normal" | "font-medium" | "font-semibold" | "font-bold";
  updatedAt: number;
}

const snapshotStore = new Map<string, StudioWorkspaceSnapshot>();
const CACHE_MAX_AGE_MS = 10 * 60 * 1000;

export function getActiveWorkspaceCacheKey(): string {
  if (typeof window === "undefined") return "personal";
  try {
    const raw = localStorage.getItem("onelink_active_workspace");
    if (raw) {
      const parsed = JSON.parse(raw) as { ownerProfileId?: string };
      if (parsed.ownerProfileId) {
        return `ws:${parsed.ownerProfileId}`;
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return "personal";
}

export function getStudioSnapshot(key: string): StudioWorkspaceSnapshot | null {
  const entry = snapshotStore.get(key);
  if (!entry) return null;
  if (Date.now() - entry.updatedAt > CACHE_MAX_AGE_MS) {
    snapshotStore.delete(key);
    return null;
  }
  return entry;
}

export function setStudioSnapshot(
  key: string,
  partial: Partial<Omit<StudioWorkspaceSnapshot, "updatedAt">>
): void {
  const prev = snapshotStore.get(key);
  snapshotStore.set(key, {
    ...prev,
    ...partial,
    updatedAt: Date.now(),
  });
}

export function clearStudioSnapshots(): void {
  snapshotStore.clear();
}
