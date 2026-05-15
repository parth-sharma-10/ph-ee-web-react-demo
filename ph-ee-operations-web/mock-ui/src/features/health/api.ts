import axios from "axios"
import type { HealthResponse, ServiceProbeResult } from "@/entities/types"

const PROBE_TIMEOUT_MS = 8_000

// Bare axios client — no tenant header, no auth interceptor. Actuator
// endpoints are typically public; if a deployment locks them down we surface
// the 401 in `error` rather than papering over it.
const probeClient = axios.create({
  timeout: PROBE_TIMEOUT_MS,
  validateStatus: () => true,
})

export async function probeService(
  serviceId: string,
  url: string
): Promise<ServiceProbeResult> {
  const t0 = performance.now()
  try {
    const res = await probeClient.get<HealthResponse>(url)
    const latencyMs = Math.round(performance.now() - t0)
    const body = (typeof res.data === "object" ? res.data : undefined) as HealthResponse | undefined

    if (res.status >= 200 && res.status < 300 && body) {
      return {
        serviceId,
        status: body.status ?? "UNKNOWN",
        latencyMs,
        body,
        checkedAt: Date.now(),
      }
    }
    return {
      serviceId,
      status: res.status === 503 ? "DOWN" : "UNKNOWN",
      latencyMs,
      error: `HTTP ${res.status}`,
      body,
      checkedAt: Date.now(),
    }
  } catch (err) {
    const latencyMs = Math.round(performance.now() - t0)
    const msg = err instanceof Error ? err.message : "Network error"
    return {
      serviceId,
      status: "UNKNOWN",
      latencyMs,
      error: msg,
      checkedAt: Date.now(),
    }
  }
}
