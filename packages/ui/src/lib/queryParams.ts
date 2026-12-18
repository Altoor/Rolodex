/**
 * Small helpers for optional, shareable page state kept in the query string.
 * They intentionally use the history API so pages do not need the Next router.
 */

/** Reads a query-string value, ignoring blanks and non-browser environments. */
export function getQueryParam(name: string): string | undefined {
  if (typeof window === "undefined") return undefined;

  const value = new URLSearchParams(window.location.search).get(name);
  return value?.trim() || undefined;
}

/** Replaces the current query string without adding a history entry. */
export function setQueryParam(
  name: string,
  value: string | number | undefined,
): void {
  if (typeof window === "undefined") return;

  const url = new URL(window.location.href);
  const nextValue = value == null ? "" : String(value);

  if (nextValue) {
    url.searchParams.set(name, nextValue);
  } else {
    url.searchParams.delete(name);
  }

  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  const next = `${url.pathname}${url.search}${url.hash}`;

  if (next !== current) {
    window.history.replaceState(null, "", next);
  }
}
