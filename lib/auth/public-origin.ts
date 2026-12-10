const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

function isLocalOrInternalHost(hostname: string) {
  return LOCAL_HOSTS.has(hostname) || hostname.endsWith(".railway.internal") || hostname.startsWith("10.") || hostname.startsWith("192.168.") || hostname.startsWith("172.");
}

function toOrigin(value: string | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value.includes("://") ? value : `https://${value}`);
    if (isLocalOrInternalHost(url.hostname)) return null;
    return url.origin;
  } catch {
    return null;
  }
}

/**
 * Returns the browser-facing origin for redirects made by server routes.
 * Railway can expose an internal request URL to the app, so request.url is
 * not always safe to use as the redirect origin behind its proxy.
 */
export function getPublicOrigin(request: Request) {
  const configuredOrigin = toOrigin(process.env.PUBLIC_SITE_URL);
  if (configuredOrigin) return configuredOrigin;

  const railwayOrigin = toOrigin(process.env.RAILWAY_PUBLIC_DOMAIN);
  if (railwayOrigin) return railwayOrigin;

  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const forwardedOrigin = toOrigin(
    forwardedHost ? `${request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https"}://${forwardedHost}` : undefined,
  );
  if (forwardedOrigin) return forwardedOrigin;

  return new URL(request.url).origin;
}
