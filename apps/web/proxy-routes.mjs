/**
 * Paths the web server forwards to the backend.
 *
 * Everything else is served by Next.js. Keep this list narrow: `/files` is a
 * UI page, only the upload and content endpoints move to the backend.
 */
export function shouldProxyPath(pathname) {
  if (pathname === "/graphql" || pathname === "/graphql/") return true;
  if (pathname === "/health" || pathname === "/health/") return true;
  if (pathname === "/files/upload" || pathname === "/files/upload/") return true;
  if (/^\/files\/\d+\/content\/?$/.test(pathname)) return true;
  // The outward REST API and its WebSocket routes. Exact `/api` is the web UI
  // page, so only paths below `/api/` are proxied.
  if (pathname.startsWith("/api/")) return true;
  return false;
}
