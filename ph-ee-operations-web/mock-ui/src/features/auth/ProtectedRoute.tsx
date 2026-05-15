import { type ReactNode } from "react"
import { Navigate, useLocation } from "react-router-dom"
import { useAuthStore } from "@/shared/lib/auth/store"
import { env } from "@/shared/lib/env"

interface ProtectedRouteProps {
  children: ReactNode
  /** Allow only if user has at least one of these roles. Empty = any authenticated user. */
  roles?: string[]
  /** Where to redirect when unauthenticated. */
  redirectTo?: string
}

export function ProtectedRoute({
  children,
  roles = [],
  redirectTo = "/login",
}: ProtectedRouteProps) {
  const location = useLocation()
  const isAuthed = useAuthStore((s) => s.isAuthenticated())
  const userRoles = useAuthStore((s) => s.roles)
  const hydrated = useAuthStore((s) => s.hydrated)

  // OAuth disabled => bypass entirely (dev mode)
  if (!env.oauth.enabled) return <>{children}</>

  if (!hydrated) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-blue-500/30 border-t-blue-500" />
      </div>
    )
  }

  if (!isAuthed) {
    return <Navigate to={redirectTo} state={{ from: location }} replace />
  }

  if (roles.length > 0) {
    const allowed = roles.some((r) => userRoles.includes(r))
    if (!allowed) {
      return <Navigate to="/app/dashboard" replace />
    }
  }

  return <>{children}</>
}
