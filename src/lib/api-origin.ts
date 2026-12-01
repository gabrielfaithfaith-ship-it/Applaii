/** Mutating API requests must carry an Origin matching the public host. */

function matchingHost(origin: string, host: string | null, forwardedHost: string | null) {
  const candidates = [forwardedHost?.split(",")[0]?.trim(), host?.trim()].filter(
    (value): value is string => Boolean(value),
  );
  return candidates.some((candidate) => candidate.toLowerCase() === origin.toLowerCase());
}

export function isSameOriginRequest(request: Request) {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite === "same-origin" || fetchSite === "none") return true;

  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    const originHost = new URL(origin).host;
    return matchingHost(
      originHost,
      request.headers.get("host"),
      request.headers.get("x-forwarded-host"),
    );
  } catch {
    return false;
  }
}
