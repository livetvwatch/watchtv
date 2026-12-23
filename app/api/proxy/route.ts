import { NextRequest, NextResponse } from "next/server";


export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const targetUrl = searchParams.get("url");

  if (!targetUrl) {
    return NextResponse.json({ error: "Missing url parameter" }, { status: 400 });
  }

  try {
    const parsedTarget = new URL(targetUrl);
    if (!["http:", "https:"].includes(parsedTarget.protocol)) {
      return NextResponse.json({ error: "Invalid protocol" }, { status: 400 });
    }

    const headers: Record<string, string> = {
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      Accept: "*/*",
      "Accept-Language": "en-US,en;q=0.9,bn;q=0.8",
      Referer: `${parsedTarget.protocol}//${parsedTarget.host}/`,
      Origin: `${parsedTarget.protocol}//${parsedTarget.host}`,
    };

    // Forward range header if present for chunk streaming
    const range = request.headers.get("range");
    if (range) {
      headers["Range"] = range;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    const upstreamResponse = await fetch(targetUrl, {
      headers,
      signal: controller.signal,
      cache: "no-store",
    });

    clearTimeout(timeout);

    if (!upstreamResponse.ok && upstreamResponse.status !== 206) {
      return NextResponse.json(
        { error: `Upstream error: ${upstreamResponse.status} ${upstreamResponse.statusText}` },
        { status: upstreamResponse.status }
      );
    }

    const contentType = upstreamResponse.headers.get("content-type") || "";
    const isM3U8 =
      targetUrl.includes(".m3u8") ||
      contentType.includes("mpegurl") ||
      contentType.includes("application/x-mpegURL") ||
      contentType.includes("application/vnd.apple.mpegurl");

    if (isM3U8) {
      const text = await upstreamResponse.text();
      const baseUrl = new URL(upstreamResponse.url || targetUrl);

      // Rewrite relative URLs inside the playlist to go through this proxy
      const rewrittenLines = text.split("\n").map((line) => {
        const trimmed = line.trim();
        if (!trimmed) return line;

        // Attribute URIs like URI="sub.m3u8" or URI="key.key"
        if (trimmed.startsWith("#") && trimmed.includes('URI="')) {
          return trimmed.replace(/URI="([^"]+)"/g, (match, uri) => {
            try {
              const absUrl = new URL(uri, baseUrl).toString();
              return `URI="/api/proxy?url=${encodeURIComponent(absUrl)}"`;
            } catch {
              return match;
            }
          });
        }

        // Comment or tag
        if (trimmed.startsWith("#")) {
          return line;
        }

        // Media or Sub-manifest URI
        try {
          const absUrl = new URL(trimmed, baseUrl).toString();
          return `/api/proxy?url=${encodeURIComponent(absUrl)}`;
        } catch {
          return line;
        }
      });

      const rewrittenM3u8 = rewrittenLines.join("\n");

      return new NextResponse(rewrittenM3u8, {
        status: upstreamResponse.status,
        headers: {
          "Content-Type": "application/vnd.apple.mpegurl; charset=utf-8",
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
          "Access-Control-Allow-Headers": "*",
          "Cache-Control": "no-cache, no-store, must-revalidate",
        },
      });
    }

    // Binary stream (TS, AAC, MP4, etc.)
    const responseHeaders = new Headers();
    responseHeaders.set("Access-Control-Allow-Origin", "*");
    responseHeaders.set("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
    responseHeaders.set("Access-Control-Allow-Headers", "*");
    responseHeaders.set("Cache-Control", "public, max-age=60");

    if (contentType) responseHeaders.set("Content-Type", contentType);
    const contentLength = upstreamResponse.headers.get("content-length");
    if (contentLength) responseHeaders.set("Content-Length", contentLength);
    const contentRange = upstreamResponse.headers.get("content-range");
    if (contentRange) responseHeaders.set("Content-Range", contentRange);

    return new NextResponse(upstreamResponse.body, {
      status: upstreamResponse.status,
      headers: responseHeaders,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: "Proxy request failed", details: message }, { status: 502 });
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
      "Access-Control-Allow-Headers": "*",
    },
  });
}
