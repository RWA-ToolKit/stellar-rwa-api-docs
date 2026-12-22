/** Health of the live API/testnet as last reported to the docs build. */
export type ApiStatus = "operational" | "degraded" | "outage";

const STATUSES: readonly ApiStatus[] = ["operational", "degraded", "outage"];

/**
 * Build-time API health, set from the most recent testnet-integration result
 * (e.g. NEXT_PUBLIC_API_STATUS=degraded). Unset means "unknown", which hides the banner.
 */
export const API_STATUS = process.env.NEXT_PUBLIC_API_STATUS;

/** Returns the status when `raw` is a known value, otherwise null (banner hidden). */
export function resolveApiStatus(raw?: string): ApiStatus | null {
  const candidate = (raw ?? "").trim().toLowerCase();
  return (STATUSES as readonly string[]).includes(candidate) ? (candidate as ApiStatus) : null;
}
