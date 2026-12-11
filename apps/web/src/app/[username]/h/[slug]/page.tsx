import React, { Suspense, cache } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getApiBaseUrl } from "@/lib/api-config";
import type { PublicHubResponse } from "@/lib/api-client";
import { PageViewTracker } from "@/components/profile/PageViewTracker";
import { HubMicroLandingView } from "@/components/profile/HubMicroLandingView";

const getPublicHub = cache(
  async (username: string, slug: string): Promise<PublicHubResponse | null> => {
    const cleanUser = username.replace(/^%40|^@/, "").toLowerCase().trim();
    const cleanSlug = decodeURIComponent(slug).toLowerCase().trim();
    if (!cleanUser || !cleanSlug) return null;

    const apiUrl = getApiBaseUrl();
    try {
      const res = await fetch(
        `${apiUrl}/api/profiles/${encodeURIComponent(cleanUser)}/hub/${encodeURIComponent(cleanSlug)}`,
        { cache: "no-store" }
      );
      if (!res.ok) return null;
      return (await res.json()) as PublicHubResponse;
    } catch {
      return null;
    }
  }
);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string; slug: string }>;
}): Promise<Metadata> {
  const { username, slug } = await params;
  const data = await getPublicHub(username, slug);
  if (!data) {
    return { title: "HUB Not Found | OneLink" };
  }

  const creatorName = data.profile.title || `@${data.profile.username}`;
  const description =
    data.hub.hubConfig?.summary ||
    data.profile.bio ||
    `${data.hub.title} by ${creatorName} on OneLink`;
  const coverImage =
    data.hub.hubConfig?.coverImageUrl ||
    (data.hub.thumbnailUrl && !data.hub.thumbnailUrl.startsWith("icon:")
      ? data.hub.thumbnailUrl
      : undefined);

  return {
    title: `${data.hub.title} | ${creatorName}`,
    description,
    openGraph: {
      title: `${data.hub.title} | ${creatorName}`,
      description,
      ...(coverImage ? { images: [{ url: coverImage }] } : {}),
    },
  };
}

function HubPageSkeleton() {
  return (
    <div className="min-h-screen bg-[#09090b] flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-xl space-y-4 animate-pulse">
        <div className="h-44 w-full rounded-2xl bg-zinc-900 border border-white/10" />
        <div className="h-6 w-2/3 rounded-lg bg-zinc-900" />
        <div className="h-14 w-full rounded-2xl bg-zinc-900" />
        <div className="h-14 w-full rounded-2xl bg-zinc-900" />
      </div>
    </div>
  );
}

async function PublicHubContent({
  params,
}: {
  params: Promise<{ username: string; slug: string }>;
}) {
  const { username, slug } = await params;
  const data = await getPublicHub(username, slug);
  if (!data) {
    notFound();
  }

  return (
    <>
      <PageViewTracker profileId={data.profile.id} />
      <HubMicroLandingView data={data} />
    </>
  );
}

export default function PublicHubPage({
  params,
}: {
  params: Promise<{ username: string; slug: string }>;
}) {
  return (
    <Suspense fallback={<HubPageSkeleton />}>
      <PublicHubContent params={params} />
    </Suspense>
  );
}
