import { useLocation, useNavigate } from "react-router-dom"
import { ChevronDown, Globe, Building2, FlaskConical } from "lucide-react"
import { useAuthStore } from "@/shared/lib/auth/store"
import { logout } from "@/features/auth/api/keycloak.api"
import { env } from "@/shared/lib/env"
import { isMockMode } from "@/shared/lib/mockMode"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"

const routeMeta: Record<string, { label: string; parent: string }> = {
  dashboard:        { label: "Dashboard",          parent: "Payment Hub EE" },
  batches:          { label: "Batch Payments",     parent: "Payment Hub EE" },
  transfers:        { label: "Transfers",          parent: "Payment Hub EE" },
  vouchers:         { label: "Voucher Management", parent: "Payment Hub EE" },
  "account-mapper": { label: "Account Management", parent: "Payment Hub EE" },
  tasks:            { label: "Approval Queue",     parent: "Payment Hub EE" },
  users:            { label: "User Management",    parent: "Payment Hub EE" },
  config:           { label: "Settings",           parent: "Payment Hub EE" },
  audit:            { label: "Audit Trails",       parent: "Payment Hub EE" },
  analytics:        { label: "Analytics",          parent: "Payment Hub EE" },
}

export function Topbar() {
  const location = useLocation()
  const navigate = useNavigate()
  const tenant   = useAuthStore((s) => s.tenant)
  const setTenant = useAuthStore((s) => s.setTenant)
  const user     = useAuthStore((s) => s.user)
  const roles    = useAuthStore((s) => s.roles)

  const segments = location.pathname.split("/").filter(Boolean)
  const currentSegment = segments[segments.length - 1] ?? "dashboard"
  const meta = routeMeta[currentSegment] ?? { label: currentSegment, parent: "Payment Hub EE" }

  const username = user?.username ?? user?.preferred_username ?? "Operations"
  const initials = username.slice(0, 2).toUpperCase()
  const displayRole = roles[0] ?? "Operations"

  const handleLogout = async () => {
    await logout()
    navigate("/login")
  }

  return (
    <header className="flex h-11 flex-shrink-0 items-center justify-between border-b border-slate-200 bg-white px-5">
      <div className="flex items-center gap-1.5 text-[13px]">
        <span className="text-slate-400">{meta.parent}</span>
        <ChevronDown className="h-3 w-3 -rotate-90 text-slate-300" />
        <span className="font-semibold text-slate-800">{meta.label}</span>
      </div>

      <div className="flex items-center gap-3">
        {/* Demo mode badge */}
        {isMockMode() && (
          <span
            title="OAuth disabled — pages render seeded mock data. Flip VITE_OAUTH_ENABLED + VITE_AUTH_ENABLED to hit a live backend."
            className="flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-700"
          >
            <FlaskConical className="h-3 w-3" />
            Demo
          </span>
        )}

        {/* Tenant selector */}
        {env.tenant.available.length > 1 && (
          <div className="flex items-center gap-1.5">
            <Building2 className="h-3.5 w-3.5 text-slate-400" />
            <Select value={tenant} onValueChange={setTenant}>
              <SelectTrigger className="h-7 w-[120px] border-slate-200 text-[12px] font-medium">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {env.tenant.available.map((t) => (
                  <SelectItem key={t} value={t} className="text-xs">
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Language */}
        <div className="flex items-center gap-1 text-[12px] text-slate-500">
          <Globe className="h-3.5 w-3.5" />
          <span>{env.i18n.defaultLanguage.toUpperCase()}</span>
        </div>

        {/* User dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-1.5 rounded-md px-2 py-1 hover:bg-slate-100 transition-colors">
              <div className={cn(
                "flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold",
                "bg-blue-100 text-blue-700"
              )}>
                {initials}
              </div>
              <span className="text-[12px] font-medium text-slate-700">{username}</span>
              <ChevronDown className="h-3 w-3 text-slate-400" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <div className="px-2 py-1.5">
              <p className="text-[12px] font-semibold text-slate-800">{username}</p>
              <p className="text-[11px] text-slate-400">{user?.email ?? `${tenant} · ${displayRole}`}</p>
            </div>
            <DropdownMenuSeparator />
            {roles.length > 0 && (
              <>
                <div className="px-2 py-1">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Roles</p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {roles.slice(0, 4).map((r) => (
                      <span key={r} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                        {r}
                      </span>
                    ))}
                  </div>
                </div>
                <DropdownMenuSeparator />
              </>
            )}
            <DropdownMenuItem className="text-xs text-red-600" onClick={handleLogout}>
              Sign Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
