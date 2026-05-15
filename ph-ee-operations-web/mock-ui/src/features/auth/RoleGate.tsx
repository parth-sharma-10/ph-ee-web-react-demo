import { type ReactNode } from "react"
import { useAuthStore } from "@/shared/lib/auth/store"
import { env } from "@/shared/lib/env"

interface RoleGateProps {
  children: ReactNode
  /** Render only if the user has any of these roles. */
  anyOf?: string[]
  /** Render only if the user has all of these roles. */
  allOf?: string[]
  /** Optional fallback to render when access is denied. */
  fallback?: ReactNode
}

export function RoleGate({ children, anyOf, allOf, fallback = null }: RoleGateProps) {
  const userRoles = useAuthStore((s) => s.roles)

  // When OAuth is disabled, allow everything
  if (!env.oauth.enabled) return <>{children}</>

  if (anyOf && anyOf.length > 0) {
    const allowed = anyOf.some((r) => userRoles.includes(r))
    if (!allowed) return <>{fallback}</>
  }
  if (allOf && allOf.length > 0) {
    const allowed = allOf.every((r) => userRoles.includes(r))
    if (!allowed) return <>{fallback}</>
  }

  return <>{children}</>
}

export function useHasRole(role: string): boolean {
  const userRoles = useAuthStore((s) => s.roles)
  if (!env.oauth.enabled) return true
  return userRoles.includes(role)
}

export function useHasAnyRole(roles: string[]): boolean {
  const userRoles = useAuthStore((s) => s.roles)
  if (!env.oauth.enabled) return true
  return roles.some((r) => userRoles.includes(r))
}
