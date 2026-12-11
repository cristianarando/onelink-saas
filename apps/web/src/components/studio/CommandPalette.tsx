"use client";

import React, { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Copy,
  CreditCard,
  ExternalLink,
  Layers,
  Link as LinkIcon,
  Plus,
  QrCode,
  Search,
  Settings,
  Shield,
  Sliders,
} from "lucide-react";

export interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  username: string;
  isAdmin?: boolean;
  onCopyProfileUrl: () => void;
  onOpenQrStudio: () => void;
}

interface CommandItem {
  id: string;
  label: string;
  hint: string;
  group: "Navigate" | "Quick Actions";
  keywords: string;
  icon: React.ComponentType<{ className?: string }>;
  run: () => void;
}

function CommandPaletteInner({
  onClose,
  username,
  isAdmin,
  onCopyProfileUrl,
  onOpenQrStudio,
}: Omit<CommandPaletteProps, "isOpen">) {
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const items = useMemo<CommandItem[]>(() => {
    const cleanUser = username.replace(/^@/, "").toLowerCase();
    const isLinksRoute = pathname === "/studio" || pathname === "/studio/links";

    const list: CommandItem[] = [
      {
        id: "action-new-link",
        label: "Create New Link",
        hint: "Add URL, embed, or note",
        group: "Quick Actions",
        keywords: "add link create new url shortcut",
        icon: Plus,
        run: () => {
          onClose();
          if (isLinksRoute) {
            window.dispatchEvent(
              new CustomEvent("onelink:studio-command", {
                detail: { action: "new-link" },
              })
            );
          } else {
            router.push("/studio/links?action=new-link");
          }
        },
      },
      {
        id: "action-new-hub",
        label: "Create HUB Micro-Landing",
        hint: "Enterprise /h/slug builder",
        group: "Quick Actions",
        keywords: "hub micro landing page create",
        icon: Layers,
        run: () => {
          onClose();
          if (isLinksRoute) {
            window.dispatchEvent(
              new CustomEvent("onelink:studio-command", {
                detail: { action: "new-hub" },
              })
            );
          } else {
            router.push("/studio/links?action=new-hub");
          }
        },
      },
      {
        id: "action-copy-url",
        label: "Copy Public Profile URL",
        hint: `onelink.bio/${cleanUser}`,
        group: "Quick Actions",
        keywords: "share copy url bio",
        icon: Copy,
        run: () => {
          onCopyProfileUrl();
          onClose();
        },
      },
      {
        id: "action-qr",
        label: "Open QR Code Studio",
        hint: "Download branded QR badge",
        group: "Quick Actions",
        keywords: "qr code studio scan",
        icon: QrCode,
        run: () => {
          onClose();
          onOpenQrStudio();
        },
      },
      {
        id: "action-view-public",
        label: "Open Live Public Profile",
        hint: `/${cleanUser}`,
        group: "Quick Actions",
        keywords: "preview live public page",
        icon: ExternalLink,
        run: () => {
          onClose();
          if (typeof window !== "undefined") {
            window.open(`/${cleanUser}`, "_blank", "noopener,noreferrer");
          }
        },
      },
      {
        id: "nav-links",
        label: "Links & Content",
        hint: "/studio/links",
        group: "Navigate",
        keywords: "links manager hubs health routing",
        icon: LinkIcon,
        run: () => {
          onClose();
          router.push("/studio/links");
        },
      },
      {
        id: "nav-appearance",
        label: "Appearance & Bento Layout",
        hint: "/studio/appearance",
        group: "Navigate",
        keywords: "appearance theme kinetic bento substrates colors",
        icon: Sliders,
        run: () => {
          onClose();
          router.push("/studio/appearance");
        },
      },
      {
        id: "nav-analytics",
        label: "Analytics & 90d Heatmap",
        hint: "/studio/analytics",
        group: "Navigate",
        keywords: "analytics metrics clicks heatmap hours",
        icon: BarChart3,
        run: () => {
          onClose();
          router.push("/studio/analytics");
        },
      },
      {
        id: "nav-billing",
        label: "Plans, Billing & Team RBAC",
        hint: "/studio/billing",
        group: "Navigate",
        keywords: "billing pro enterprise team upgrade",
        icon: CreditCard,
        run: () => {
          onClose();
          router.push("/studio/billing");
        },
      },
      {
        id: "nav-settings",
        label: "Workspace Settings",
        hint: "/studio/settings",
        group: "Navigate",
        keywords: "settings seo vcard profile",
        icon: Settings,
        run: () => {
          onClose();
          router.push("/studio/settings");
        },
      },
    ];

    if (isAdmin) {
      list.push({
        id: "nav-admin",
        label: "Sentinel AI Moderation",
        hint: "/admin/moderation",
        group: "Navigate",
        keywords: "admin sentinel ai moderation",
        icon: Shield,
        run: () => {
          onClose();
          router.push("/admin/moderation");
        },
      });
    }

    return list;
  }, [
    username,
    pathname,
    isAdmin,
    onClose,
    onCopyProfileUrl,
    onOpenQrStudio,
    router,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.hint.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q)
    );
  }, [items, query]);

  const safeIndex = filtered.length > 0 ? Math.min(activeIndex, filtered.length - 1) : 0;

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((prev) =>
          filtered.length > 0 ? (prev + 1) % filtered.length : 0
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((prev) =>
          filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0
        );
      } else if (e.key === "Enter" && filtered[safeIndex]) {
        e.preventDefault();
        filtered[safeIndex].run();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [filtered, safeIndex, onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Studio Command Palette"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-start justify-center pt-[12vh] p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl bg-[#121215] border border-white/15 shadow-2xl overflow-hidden text-zinc-100"
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-white/10">
          <Search className="w-4 h-4 text-zinc-400 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Jump to Studio page or run an action..."
            className="w-full bg-transparent text-sm text-white placeholder-zinc-500 focus:outline-none"
            autoFocus
          />
          <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 border border-white/10 text-[10px] font-mono text-zinc-400">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-1 custom-scrollbar">
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-xs text-zinc-500">
              No matching Studio commands for &ldquo;{query}&rdquo;.
            </p>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              const selected = idx === safeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={item.run}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                    selected
                      ? "bg-white text-zinc-950"
                      : "text-zinc-200 hover:bg-white/5"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        selected ? "text-zinc-950" : "text-emerald-400"
                      }`}
                    />
                    <span className="text-xs sm:text-sm font-medium truncate">
                      {item.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-[10px] font-mono ${
                        selected ? "text-zinc-700" : "text-zinc-500"
                      }`}
                    >
                      {item.hint}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 border-t border-white/5 bg-black/30 flex items-center justify-between text-[10px] font-mono text-zinc-500">
          <span>↑↓ Navigate · ↵ Select</span>
          <span>⌘K / Ctrl+K</span>
        </div>
      </div>
    </div>
  );
}

export function CommandPalette({ isOpen, ...props }: CommandPaletteProps) {
  if (!isOpen) return null;
  return <CommandPaletteInner {...props} />;
}
