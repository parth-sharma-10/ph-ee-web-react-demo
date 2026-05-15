import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"
import { env } from "@/shared/lib/env"

export interface AuthUser {
  username: string
  email?: string
  firstName?: string
  lastName?: string
  sub?: string
  preferred_username?: string
}

export interface OAuthToken {
  access_token: string
  token_type: string
  refresh_token: string
  expires_in: number
  refresh_expires_in?: number
  scope?: string
  jti?: string
  issuedAt: number
}

interface AuthState {
  // Persisted (sessionStorage)
  refreshToken: string | null
  user: AuthUser | null
  roles: string[]
  tenant: string

  // In-memory only (lost on hard refresh, restored via /token introspect)
  accessToken: string | null
  expiresAt: number | null
  hydrated: boolean

  // Actions
  setSession: (token: OAuthToken, user: AuthUser, roles: string[]) => void
  setTenant: (tenant: string) => void
  setUser: (user: AuthUser, roles: string[]) => void
  updateAccessToken: (token: OAuthToken) => void
  clear: () => void
  setHydrated: (v: boolean) => void

  // Selectors
  isAuthenticated: () => boolean
  hasRole: (role: string) => boolean
  hasAnyRole: (roles: string[]) => boolean
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      refreshToken: null,
      user: null,
      roles: [],
      tenant: env.tenant.default,
      accessToken: null,
      expiresAt: null,
      hydrated: false,

      setSession: (token, user, roles) =>
        set({
          accessToken: token.access_token,
          refreshToken: token.refresh_token,
          expiresAt: token.issuedAt + token.expires_in * 1000,
          user,
          roles,
        }),

      setTenant: (tenant) => set({ tenant }),

      setUser: (user, roles) => set({ user, roles }),

      updateAccessToken: (token) =>
        set({
          accessToken: token.access_token,
          refreshToken: token.refresh_token,
          expiresAt: token.issuedAt + token.expires_in * 1000,
        }),

      clear: () =>
        set({
          accessToken: null,
          refreshToken: null,
          expiresAt: null,
          user: null,
          roles: [],
        }),

      setHydrated: (v) => set({ hydrated: v }),

      isAuthenticated: () => {
        const { accessToken, expiresAt } = get()
        if (!env.oauth.enabled) return true // bypass when oauth is off
        if (!accessToken || !expiresAt) return false
        return Date.now() < expiresAt
      },

      hasRole: (role) => get().roles.includes(role),
      hasAnyRole: (roles) => {
        const userRoles = get().roles
        return roles.some((r) => userRoles.includes(r))
      },
    }),
    {
      name: "phee-auth",
      storage: createJSONStorage(() => sessionStorage),
      partialize: (s) => ({
        refreshToken: s.refreshToken,
        user: s.user,
        roles: s.roles,
        tenant: s.tenant,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true)
      },
    }
  )
)

export function getAccessToken(): string | null {
  return useAuthStore.getState().accessToken
}

export function getTenant(): string {
  return useAuthStore.getState().tenant
}
