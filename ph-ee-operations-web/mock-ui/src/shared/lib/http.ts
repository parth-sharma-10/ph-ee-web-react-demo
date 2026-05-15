import axios, {
  AxiosError,
  AxiosHeaders,
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from "axios"
import { env } from "@/shared/lib/env"
import { useAuthStore } from "@/shared/lib/auth/store"

// ─── Custom request config with optional opts ──────────────────────────────
export interface PheeRequestConfig extends AxiosRequestConfig {
  /** Skip Authorization header (for public/keycloak endpoints) */
  skipAuth?: boolean
  /** Skip Platform-TenantId header */
  skipTenant?: boolean
  /** Skip global error handler */
  skipErrorHandler?: boolean
}

type InternalPheeConfig = InternalAxiosRequestConfig & {
  skipAuth?: boolean
  skipTenant?: boolean
  skipErrorHandler?: boolean
}

// ─── Axios factory ─────────────────────────────────────────────────────────
function createClient(baseURL: string): AxiosInstance {
  const client = axios.create({
    baseURL,
    timeout: 30_000,
    headers: { "Content-Type": "application/json" },
  })

  // Request: inject Bearer + tenant
  client.interceptors.request.use((config) => {
    const cfg = config as InternalPheeConfig
    const headers = AxiosHeaders.from(cfg.headers)
    const { accessToken, tenant } = useAuthStore.getState()

    if (!cfg.skipAuth && env.oauth.enabled && env.oauth.forwardBearer && accessToken) {
      headers.set("Authorization", `Bearer ${accessToken}`)
    }
    if (!cfg.skipTenant && tenant) {
      headers.set("Platform-TenantId", tenant)
    }
    cfg.headers = headers
    return cfg
  })

  // Response: 401 handler — kicks off refresh flow
  client.interceptors.response.use(
    (res) => res,
    async (error: AxiosError) => {
      const cfg = error.config as InternalPheeConfig & { _retried?: boolean }
      const status = error.response?.status

      if (
        status === 401 &&
        env.oauth.enabled &&
        cfg &&
        !cfg._retried &&
        !cfg.skipAuth
      ) {
        cfg._retried = true
        try {
          // Lazy import to avoid circular dep
          const { refreshAccessToken } = await import("@/features/auth/api/keycloak.api")
          await refreshAccessToken()
          // Retry the original request with new token
          const newToken = useAuthStore.getState().accessToken
          if (newToken) {
            const headers = AxiosHeaders.from(cfg.headers)
            headers.set("Authorization", `Bearer ${newToken}`)
            cfg.headers = headers
            return client.request(cfg)
          }
        } catch (refreshError) {
          useAuthStore.getState().clear()
          // Redirect to login at the app level
          if (typeof window !== "undefined") {
            window.location.href = "/login"
          }
          return Promise.reject(refreshError)
        }
      }

      return Promise.reject(error)
    }
  )

  return client
}

// ─── Public clients ────────────────────────────────────────────────────────
// In demo mode (window.env empty + no .env.local) some URLs may be undefined.
// We coerce to "" so axios.create() accepts them; the API clients then
// short-circuit to seeded fixtures via isMockMode() before any real call.
export const opsClient      = createClient(env.backend.operations        ?? "")
export const bulkClient     = createClient(env.backend.bulkConnectorOps  ?? "")
export const vouchersClient = createClient(env.backend.vouchers          ?? "")
export const accountClient  = createClient(env.backend.account           ?? "")
export const g2pClient      = createClient(env.backend.g2pPaymentConfig  ?? "")
/** A bare client for Keycloak endpoints — no tenant header, no auto-auth */
export const keycloakClient: AxiosInstance = axios.create({
  baseURL: env.oauth.serverUrl ?? "",
  timeout: 30_000,
})

// ─── Camunda Operate (workflow visibility) ─────────────────────────────────
// Standalone session-cookie auth (OPERATE-SESSION). Same-origin via Vite proxy
// (see vite.config.ts) so SameSite=Lax cookies aren't dropped. On 401 we POST
// /api/login once and retry the original request.
export const operateClient: AxiosInstance = axios.create({
  baseURL: env.backend.operate ?? "",
  timeout: 30_000,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
})

let operateLoginInFlight: Promise<void> | null = null

async function loginOperate(): Promise<void> {
  if (operateLoginInFlight) return operateLoginInFlight
  const u = env.backend.operateUsername || "demo"
  const p = env.backend.operatePassword || "demo"
  operateLoginInFlight = (async () => {
    try {
      await axios.post(
        `${env.backend.operate ?? ""}/api/login`,
        null,
        { params: { username: u, password: p }, withCredentials: true }
      )
    } finally {
      operateLoginInFlight = null
    }
  })()
  return operateLoginInFlight
}

operateClient.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const cfg = error.config as InternalAxiosRequestConfig & { _retriedOperate?: boolean }
    if (error.response?.status === 401 && cfg && !cfg._retriedOperate) {
      cfg._retriedOperate = true
      try {
        await loginOperate()
        return operateClient.request(cfg)
      } catch (loginErr) {
        return Promise.reject(loginErr)
      }
    }
    return Promise.reject(error)
  }
)
