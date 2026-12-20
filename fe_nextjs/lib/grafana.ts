const GRAFANA_URL = (process.env.NEXT_PUBLIC_GRAFANA_URL ?? "").trim().replace(/\/+$/, "");
const WINDOW_MS = 30 * 60 * 1000;

/** Grafana "Tra cứu request" dashboard for one request, or null when NEXT_PUBLIC_GRAFANA_URL is not set. */
export function grafanaTraceUrl(traceId: string | null, at: string, baseUrl = GRAFANA_URL): string | null {
  const time = Date.parse(at);
  if (!baseUrl || !traceId || Number.isNaN(time)) return null;
  const params = new URLSearchParams({
    "var-traceId": traceId,
    from: String(time - WINDOW_MS),
    to: String(time + WINDOW_MS),
  });
  return `${baseUrl}/d/trace-lookup?${params}`;
}
