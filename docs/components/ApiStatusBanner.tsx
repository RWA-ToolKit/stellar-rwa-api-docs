import { API_STATUS, resolveApiStatus, type ApiStatus } from "@/lib/apiStatus";

interface ApiStatusBannerProps {
  /** Defaults to the build-time NEXT_PUBLIC_API_STATUS; overridable for testing. */
  status?: ApiStatus | null;
}

const MESSAGES: Record<Exclude<ApiStatus, "operational">, string> = {
  degraded:
    "The testnet API is currently degraded. Code examples on these pages may fail or return unexpected results.",
  outage:
    "The testnet API is currently unavailable. Code examples on these pages will likely fail until service is restored.",
};

export function ApiStatusBanner({
  status = resolveApiStatus(API_STATUS),
}: ApiStatusBannerProps = {}) {
  if (!status || status === "operational") return null;

  return (
    <div
      role="status"
      className="bg-brand-900/30 border-l-4 border-brand-400 px-4 py-3 mb-6 rounded-r-lg"
    >
      <p className="text-sm text-brand-200">
        <span aria-hidden="true">⚠️ </span>
        <strong>API Status:</strong> {MESSAGES[status]}
      </p>
    </div>
  );
}

export default ApiStatusBanner;
