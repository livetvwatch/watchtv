const proxyBaseUrl =
  process.env.NEXT_PUBLIC_PROXY_BASE_URL?.replace(/\/+$/, "") ?? "";

export function getProxyUrl(url: string): string {
  if (url.startsWith("/api/proxy")) {
    return `${proxyBaseUrl}${url}`;
  }

  return `${proxyBaseUrl}/api/proxy?url=${encodeURIComponent(url)}`;
}
