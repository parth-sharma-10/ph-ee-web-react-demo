import { keycloakClient } from "@/shared/lib/http"
import { env, buildKeycloakUrl } from "@/shared/lib/env"
import { useAuthStore, type OAuthToken, type AuthUser } from "@/shared/lib/auth/store"
import type { IntrospectResponse } from "@/entities/types"

interface RawTokenResponse {
  access_token: string
  token_type: string
  refresh_token: string
  expires_in: number
  refresh_expires_in?: number
  scope?: string
  jti?: string
}

function attachIssuedAt(raw: RawTokenResponse): OAuthToken {
  return { ...raw, issuedAt: Date.now() }
}

function buildBody(params: Record<string, string | undefined>): URLSearchParams {
  const body = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v != null && v !== "") body.set(k, v)
  }
  return body
}

const FORM_HEADERS = { "Content-Type": "application/x-www-form-urlencoded" }

// ─── Login: password grant ─────────────────────────────────────────────────
export async function passwordLogin(
  username: string,
  password: string
): Promise<{ token: OAuthToken; introspect: IntrospectResponse; roles: string[] }> {
  const body = buildBody({
    grant_type: "password",
    client_id: env.oauth.clientId,
    client_secret: env.oauth.clientSecret,
    username,
    password,
  })

  const tokenRes = await keycloakClient.post<RawTokenResponse>(
    buildKeycloakUrl("/token"),
    body,
    { headers: FORM_HEADERS }
  )
  const token = attachIssuedAt(tokenRes.data)

  // Introspect to extract user info + roles
  const introspect = await introspectToken(token.access_token)
  const roles = extractRoles(introspect)

  const user: AuthUser = {
    username: introspect.preferred_username,
    email: introspect.email,
    firstName: introspect.given_name,
    lastName: introspect.family_name,
    sub: introspect.sub,
    preferred_username: introspect.preferred_username,
  }

  useAuthStore.getState().setSession(token, user, roles)
  return { token, introspect, roles }
}

// ─── Refresh ───────────────────────────────────────────────────────────────
let refreshInFlight: Promise<OAuthToken> | null = null

export async function refreshAccessToken(): Promise<OAuthToken> {
  if (refreshInFlight) return refreshInFlight

  const { refreshToken } = useAuthStore.getState()
  if (!refreshToken) throw new Error("No refresh token available")

  refreshInFlight = (async () => {
    try {
      const body = buildBody({
        grant_type: "refresh_token",
        client_id: env.oauth.clientId,
        client_secret: env.oauth.clientSecret,
        refresh_token: refreshToken,
      })

      const res = await keycloakClient.post<RawTokenResponse>(
        buildKeycloakUrl("/token"),
        body,
        { headers: FORM_HEADERS }
      )
      const token = attachIssuedAt(res.data)
      useAuthStore.getState().updateAccessToken(token)
      return token
    } finally {
      refreshInFlight = null
    }
  })()

  return refreshInFlight
}

// ─── Introspect ────────────────────────────────────────────────────────────
// Keycloak's /token/introspect endpoint is server-to-server and does not emit
// CORS headers, so we can't call it from the browser. The access token is a JWT
// — decode it locally to get the same claims (preferred_username, email,
// realm_access.roles, resource_access). Same shape as the introspect response
// for the fields we consume.
export async function introspectToken(accessToken: string): Promise<IntrospectResponse> {
  return decodeJwt(accessToken)
}

function decodeJwt(token: string): IntrospectResponse {
  const seg = token.split(".")[1]
  if (!seg) throw new Error("Malformed JWT")
  const padded = seg.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((seg.length + 3) % 4)
  const json = decodeURIComponent(
    atob(padded)
      .split("")
      .map((c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0"))
      .join("")
  )
  return JSON.parse(json) as IntrospectResponse
}

// ─── User info ─────────────────────────────────────────────────────────────
export async function fetchUserInfo(accessToken: string): Promise<IntrospectResponse> {
  const res = await keycloakClient.get<IntrospectResponse>(
    buildKeycloakUrl("/userinfo"),
    {
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    }
  )
  return res.data
}

// ─── Logout ────────────────────────────────────────────────────────────────
export async function logout(): Promise<void> {
  const { refreshToken } = useAuthStore.getState()
  if (refreshToken) {
    try {
      const body = buildBody({
        client_id: env.oauth.clientId,
        client_secret: env.oauth.clientSecret,
        refresh_token: refreshToken,
      })
      await keycloakClient.post(
        buildKeycloakUrl("/logout"),
        body,
        { headers: FORM_HEADERS }
      )
    } catch {
      // best-effort logout; clear local state regardless
    }
  }
  useAuthStore.getState().clear()
}

// ─── Roles extraction ──────────────────────────────────────────────────────
export function extractRoles(introspect: IntrospectResponse): string[] {
  const roles = new Set<string>()
  introspect.realm_access?.roles?.forEach((r) => roles.add(r))
  // Operations app's roles live under resource_access.opsapp.roles
  const clientId = env.oauth.clientId
  if (clientId) {
    const clientRoles = introspect.resource_access?.[clientId]?.roles
    clientRoles?.forEach((r: string) => roles.add(r))
  }
  return Array.from(roles)
}
