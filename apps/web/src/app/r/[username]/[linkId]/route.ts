import { NextRequest, NextResponse } from "next/server";
import { getApiBaseUrl } from "@/lib/api-config";

const FORWARDED_HEADERS = [
  "cf-ipcountry",
  "x-vercel-ip-country",
  "x-country-code",
  "accept-language",
  "user-agent",
  "x-forwarded-for",
] as const;

function parseSafeHttpDestination(rawUrl: unknown): string | null {
  if (typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (
      (parsed.protocol === "https:" || parsed.protocol === "http:") &&
      !parsed.username &&
      !parsed.password
    ) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ username: string; linkId: string }> }
) {
  const { username, linkId } = await context.params;
  const cleanUsername = username.replace(/^%40|^@/, "").toLowerCase().trim();
  const fallbackUrl = new URL(
    cleanUsername ? `/${encodeURIComponent(cleanUsername)}` : "/",
    request.url
  );

  if (!linkId || !linkId.trim()) {
    return NextResponse.redirect(fallbackUrl, { status: 307 });
  }

  try {
    const apiUrl = getApiBaseUrl();
    const backendUrl = new URL(
      `${apiUrl}/api/links/resolve/${encodeURIComponent(linkId)}`
    );

    for (const key of ["country", "lang", "device", "os"] as const) {
      const value = request.nextUrl.searchParams.get(key);
      if (value && value.trim()) {
        backendUrl.searchParams.set(key, value.trim());
      }
    }

    const headers: Record<string, string> = {};
    for (const headerName of FORWARDED_HEADERS) {
      const val = request.headers.get(headerName);
      if (val) {
        headers[headerName] = val;
      }
    }

    const res = await fetch(backendUrl.toString(), {
      method: "GET",
      headers,
      cache: "no-store",
    });

    if (!res.ok) {
      return NextResponse.redirect(fallbackUrl, {
        status: 307,
        headers: { "Cache-Control": "no-store, max-age=0" },
      });
    }

    const data = (await res.json()) as {
      requiresPin?: boolean;
      username?: string;
      destinationUrl?: string | null;
    };

    const resolvedUsername =
      typeof data.username === "string" && data.username.trim()
        ? data.username.trim().toLowerCase()
        : cleanUsername;
    const ownerFallback = new URL(
      resolvedUsername ? `/${encodeURIComponent(resolvedUsername)}` : "/",
      request.url
    );

    if (data.requiresPin) {
      return NextResponse.redirect(ownerFallback, {
        status: 307,
        headers: { "Cache-Control": "no-store, max-age=0" },
      });
    }

    const safeDestination = parseSafeHttpDestination(data.destinationUrl);
    if (!safeDestination) {
      return NextResponse.redirect(ownerFallback, {
        status: 307,
        headers: { "Cache-Control": "no-store, max-age=0" },
      });
    }

    return NextResponse.redirect(safeDestination, {
      status: 307,
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch {
    return NextResponse.redirect(fallbackUrl, {
      status: 307,
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  }
}
