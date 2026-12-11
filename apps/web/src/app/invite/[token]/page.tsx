"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Users,
} from "lucide-react";
import {
  apiAcceptInvite,
  fetchCurrentUser,
  fetchInvitePreview,
  type CurrentUserSession,
  type InvitePreview,
} from "@/lib/api-client";

function AcceptInviteContent() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const token = typeof params?.token === "string" ? params.token : "";

  const [loading, setLoading] = useState(Boolean(token));
  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(
    token ? null : "Invalid invitation link."
  );
  const [currentUser, setCurrentUser] = useState<CurrentUserSession | null>(null);
  const [accepting, setAccepting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;

    let active = true;
    const load = async () => {
      try {
        const hasSession =
          typeof window !== "undefined" &&
          Boolean(localStorage.getItem("onelink_token"));

        const [inviteData, sessionUser] = await Promise.all([
          fetchInvitePreview(token),
          hasSession ? fetchCurrentUser() : Promise.resolve(null),
        ]);

        if (!active) return;
        setPreview(inviteData);
        setCurrentUser(sessionUser);
      } catch (err: unknown) {
        if (!active) return;
        setPreviewError(
          err instanceof Error
            ? err.message
            : "This workspace invitation is invalid or no longer available."
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [token]);

  const handleAccept = async () => {
    if (!token) return;
    setAccepting(true);
    setActionError(null);
    try {
      await apiAcceptInvite(token);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("workspace_changed"));
      }
      router.push("/studio/links");
    } catch (err: unknown) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Unable to accept this invitation with the signed-in account."
      );
    } finally {
      setAccepting(false);
    }
  };

  const redirectTarget = encodeURIComponent(`/invite/${token}`);

  return (
    <div className="min-h-screen bg-[#09090b] text-white flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md bg-zinc-900/90 border border-white/10 rounded-2xl p-6 sm:p-8 shadow-2xl backdrop-blur-md relative z-10">
        <div className="text-center mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 mb-3 group cursor-pointer"
            title="OneLink Home"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icon.svg"
              alt="OneLink"
              className="w-9 h-9 rounded-xl group-hover:scale-105 transition-transform"
            />
            <span className="font-bold text-xl tracking-tight text-white">
              OneLink
            </span>
          </Link>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-8 space-y-3">
            <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
            <p className="text-xs text-zinc-400">
              Loading workspace invitation details...
            </p>
          </div>
        ) : previewError || !preview ? (
          <div className="flex flex-col items-center text-center space-y-4 py-2">
            <div className="w-12 h-12 rounded-full border border-rose-500/30 bg-rose-500/10 flex items-center justify-center text-rose-400">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-white">
                Invitation Unavailable
              </h1>
              <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                {previewError || "This invitation link is invalid or has been revoked."}
              </p>
            </div>
            <Link
              href="/"
              className="mt-2 px-4 py-2 rounded-xl border border-white/10 bg-zinc-800 hover:bg-zinc-700 text-xs text-white font-medium transition-all inline-block"
            >
              Return to Home
            </Link>
          </div>
        ) : preview.expired ||
          (preview.status !== "Pending" && preview.status !== "Active") ? (
          <div className="flex flex-col items-center text-center space-y-4 py-2">
            <div className="w-12 h-12 rounded-full border border-amber-500/30 bg-amber-500/10 flex items-center justify-center text-amber-400">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-white">
                Invitation Expired
              </h1>
              <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                This collaboration invite from{" "}
                <span className="text-white font-medium">
                  @{preview.ownerUsername}
                </span>{" "}
                is no longer active. Ask the workspace owner to send a fresh invite.
              </p>
            </div>
            <Link
              href="/"
              className="mt-2 px-4 py-2 rounded-xl border border-white/10 bg-zinc-800 hover:bg-zinc-700 text-xs text-white font-medium transition-all inline-block"
            >
              Return to Home
            </Link>
          </div>
        ) : preview.status === "Active" ? (
          <div className="flex flex-col items-center text-center space-y-4 py-2">
            <div className="w-12 h-12 rounded-full border border-emerald-500/30 bg-emerald-500/10 flex items-center justify-center text-emerald-400">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-white">
                Invitation Already Accepted
              </h1>
              <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                You already joined{" "}
                <span className="text-white font-medium">
                  {preview.ownerName}
                </span>{" "}
                (@{preview.ownerUsername}) as{" "}
                <span className="text-emerald-400 font-semibold">
                  {preview.role}
                </span>
                .
              </p>
            </div>
            <Link
              href="/studio/links"
              className="w-full py-2.5 rounded-xl bg-white text-zinc-950 font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 hover:bg-zinc-200 transition-all"
            >
              <span>Open Creator Studio</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 flex items-center justify-center text-emerald-400 mx-auto">
                <Users className="w-6 h-6" />
              </div>
              <h1 className="text-xl font-bold tracking-tight text-white">
                Workspace Collaboration Invite
              </h1>
              <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                Hi <span className="text-white font-medium">{preview.inviteeName}</span>,{" "}
                <span className="text-white font-medium">{preview.ownerName}</span>{" "}
                (@{preview.ownerUsername}) invited you to collaborate on OneLink.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-zinc-950/90 border border-white/10 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-zinc-400 font-mono">Workspace</span>
                <span className="text-white font-semibold">
                  onelink.bio/{preview.ownerUsername}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-zinc-400 font-mono">Assigned Role</span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-semibold">
                  <ShieldCheck className="w-3 h-3" />
                  {preview.role}
                </span>
              </div>
              {preview.expiresAt && (
                <div className="flex items-center justify-between">
                  <span className="text-zinc-400 font-mono">Expires</span>
                  <span className="text-zinc-300">
                    {new Date(preview.expiresAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                </div>
              )}
            </div>

            {actionError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{actionError}</span>
              </div>
            )}

            {currentUser ? (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={handleAccept}
                  disabled={accepting}
                  className="w-full py-2.5 rounded-xl bg-white text-zinc-950 font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 hover:bg-zinc-200 transition-all disabled:opacity-50 cursor-pointer shadow-sm"
                >
                  {accepting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : null}
                  <span>
                    {accepting ? "Accepting Invitation..." : "Accept Invitation"}
                  </span>
                  {!accepting && <ArrowRight className="w-4 h-4" />}
                </button>
                <p className="text-[11px] text-center text-zinc-500">
                  Signed in as <span className="text-zinc-300">{currentUser.email}</span>
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                <Link
                  href={`/login?redirect=${redirectTarget}`}
                  className="w-full py-2.5 rounded-xl bg-white text-zinc-950 font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 hover:bg-zinc-200 transition-all shadow-sm"
                >
                  <span>Sign In to Accept</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href={`/register?redirect=${redirectTarget}`}
                  className="w-full py-2.5 rounded-xl border border-white/10 bg-zinc-800 hover:bg-zinc-700 text-white font-medium text-xs sm:text-sm flex items-center justify-center gap-2 transition-all"
                >
                  <span>Create Free Account</span>
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function AcceptInvitePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#09090b] text-white flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-zinc-900/70 p-6 flex items-center justify-center">
            <Loader2 className="w-5 h-5 animate-spin text-zinc-400" />
          </div>
        </div>
      }
    >
      <AcceptInviteContent />
    </Suspense>
  );
}
