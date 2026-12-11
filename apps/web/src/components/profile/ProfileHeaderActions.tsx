"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { fetchCurrentUser, CurrentUserSession } from "@/lib/api-client";
import { SlidersHorizontal, ArrowRight, QrCode, UserPlus } from "lucide-react";
import { QrCodeModal } from "@/components/studio/QrCodeModal";

interface ProfileHeaderActionsProps {
  username: string;
  displayName?: string | null;
  bio?: string | null;
  vcardEnabled?: boolean;
  socialLinks?: Array<{ platform: string; url: string }>;
  isPageLight?: boolean;
}

export function ProfileHeaderActions({
  username,
  displayName,
  bio,
  vcardEnabled = true,
  socialLinks = [],
  isPageLight = false,
}: ProfileHeaderActionsProps) {
  const [session, setSession] = useState<CurrentUserSession | null>(null);
  const [isQrOpen, setIsQrOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const token = typeof window !== "undefined" ? localStorage.getItem("onelink_token") : null;
    if (!token) {
      return;
    }

    fetchCurrentUser()
      .then((user) => {
        if (active) {
          setSession(user);
        }
      })
      .catch(() => {
        // Ignore unauthenticated errors
      });

    return () => {
      active = false;
    };
  }, []);

  const cleanTargetUsername = username.replace(/^@/, "").toLowerCase();
  const isOwner =
    Boolean(session?.profile?.username) &&
    session?.profile?.username.toLowerCase() === cleanTargetUsername;

  const publicUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/${cleanTargetUsername}`
      : `https://onelink-saas.vercel.app/${cleanTargetUsername}`;

  const handleDownloadVCard = () => {
    const safeName = (displayName || cleanTargetUsername).replace(/[\r\n;]/g, " ").trim();
    const safeBio = (bio || "").replace(/[\r\n]/g, " ").trim();

    const lines = [
      "BEGIN:VCARD",
      "VERSION:3.0",
      `FN:${safeName}`,
      `NICKNAME:@${cleanTargetUsername}`,
      `URL:${publicUrl}`,
    ];
    if (safeBio) {
      lines.push(`NOTE:${safeBio}`);
    }
    const emailLink = socialLinks.find((s) => s.platform === "EMAIL")?.url;
    if (emailLink) {
      lines.push(`EMAIL;TYPE=INTERNET:${emailLink.replace(/^mailto:/i, "")}`);
    }
    socialLinks
      .filter((s) => s.platform !== "EMAIL" && s.url)
      .slice(0, 6)
      .forEach((s) => {
        lines.push(`X-SOCIALPROFILE;type=${s.platform.toLowerCase()}:${s.url}`);
      });
    lines.push("END:VCARD");

    const blob = new Blob([lines.join("\r\n") + "\r\n"], {
      type: "text/vcard;charset=utf-8",
    });
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = `${cleanTargetUsername}.vcf`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  };

  const iconButtonClass = isPageLight
    ? "w-8 h-8 shrink-0 rounded-full flex items-center justify-center bg-black/5 hover:bg-black/10 text-zinc-900 border border-black/10 transition-all cursor-pointer active:scale-95"
    : "w-8 h-8 shrink-0 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/20 text-white border border-white/10 transition-all cursor-pointer active:scale-95";

  const secondaryPillClass = isPageLight
    ? "text-[11px] font-medium px-2.5 py-1 whitespace-nowrap shrink-0 rounded-full bg-black/5 hover:bg-black/10 text-zinc-900 border border-black/10 transition-all flex items-center gap-1 active:scale-95 shadow-xs"
    : "text-[11px] font-medium px-2.5 py-1 whitespace-nowrap shrink-0 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/10 transition-all flex items-center gap-1 active:scale-95 shadow-xs";

  const vcardButton = vcardEnabled ? (
    <button
      type="button"
      onClick={handleDownloadVCard}
      aria-label="Save Contact Card (.vcf)"
      title="Save Contact Card (.vcf)"
      className={iconButtonClass}
    >
      <UserPlus className="w-3.5 h-3.5" />
    </button>
  ) : null;

  const qrButton = (
    <button
      type="button"
      onClick={() => setIsQrOpen(true)}
      aria-label="Show Profile QR Code"
      title="Open QR Code Studio"
      className={iconButtonClass}
    >
      <QrCode className="w-3.5 h-3.5" />
    </button>
  );

  return (
    <div className="flex items-center gap-1.5 shrink-0">
      {vcardButton}
      {qrButton}
      {isOwner ? (
        <Link
          href="/studio/links"
          className={`text-[11px] font-semibold px-2.5 sm:px-3 py-1 whitespace-nowrap shrink-0 rounded-full transition-all flex items-center gap-1.5 active:scale-95 shadow-sm ${
            isPageLight
              ? "bg-zinc-950 text-white hover:bg-zinc-800"
              : "bg-white text-zinc-950 hover:bg-zinc-200"
          }`}
          title="Edit your bio page in Studio"
        >
          <SlidersHorizontal className="w-3 h-3" />
          <span className="hidden sm:inline">Edit in Studio</span>
          <span className="sm:hidden">Edit</span>
        </Link>
      ) : session ? (
        <Link
          href="/studio/links"
          className={secondaryPillClass}
          title="Go to your Creator Studio"
        >
          <span className="hidden sm:inline">My Studio</span>
          <span className="sm:hidden">Studio</span>
          <ArrowRight className="w-3 h-3 opacity-75" />
        </Link>
      ) : (
        <Link
          href="/register"
          className={secondaryPillClass}
          title="Create your own OneLink page"
        >
          <span className="hidden sm:inline">Create your OneLink</span>
          <span className="sm:hidden">Join</span>
          <span className="text-[10px] opacity-75">→</span>
        </Link>
      )}

      <QrCodeModal
        isOpen={isQrOpen}
        onClose={() => setIsQrOpen(false)}
        profileUrl={publicUrl}
        username={cleanTargetUsername}
      />
    </div>
  );
}
