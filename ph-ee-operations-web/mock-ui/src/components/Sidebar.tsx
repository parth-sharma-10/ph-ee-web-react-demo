import { NavLink, useNavigate } from "react-router-dom"
import {
  LogOut,
  ChevronLeft,
  ChevronRight,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useAuthStore } from "@/shared/lib/auth/store"
import { logout } from "@/features/auth/api/keycloak.api"
import { env } from "@/shared/lib/env"
import { sidebarModulesFor, type AppModule } from "@/app/modules"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

interface SidebarProps {
  collapsed: boolean
  onCollapse: (v: boolean) => void
}

function NavItemRow({ module, collapsed }: { module: AppModule; collapsed: boolean }) {
  const Icon = module.sidebar!.icon
  const label = module.sidebar!.label
  const to = `/app/${module.path}`

  const link = (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cn(
          "flex items-center gap-3 rounded-md px-3 py-2 text-[13px] transition-colors",
          collapsed && "justify-center px-2",
          isActive
            ? "bg-blue-600 text-white"
            : "text-slate-400 hover:bg-slate-800 hover:text-slate-100"
        )
      }
    >
      <Icon className="h-4 w-4 flex-shrink-0" />
      {!collapsed && <span className="truncate">{label}</span>}
    </NavLink>
  )

  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>{link}</TooltipTrigger>
        <TooltipContent side="right" className="text-xs">{label}</TooltipContent>
      </Tooltip>
    )
  }
  return link
}

export function Sidebar({ collapsed, onCollapse }: SidebarProps) {
  const navigate = useNavigate()
  const roles = useAuthStore((s) => s.roles)
  const user = useAuthStore((s) => s.user)

  const visible = sidebarModulesFor(roles, env.oauth.enabled)

  const handleSignOut = async () => {
    await logout()
    navigate("/login")
  }

  return (
    <TooltipProvider delayDuration={0}>
      <aside
        className={cn(
          "relative flex flex-col border-r border-slate-800 bg-[#1a2332] transition-all duration-300 ease-in-out flex-shrink-0",
          collapsed ? "w-[56px]" : "w-[220px]"
        )}
      >
        {/* Brand */}
        <div className={cn(
          "flex items-center border-b border-slate-800 py-4",
          collapsed ? "justify-center px-2" : "gap-2.5 px-4"
        )}>
          <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded bg-blue-600">
            <svg width="14" height="14" viewBox="0 0 28 28" fill="none">
              <path d="M6 8h4l4 6 4-6h4v12h-3.5V13l-4.5 6.5-4.5-6.5V20H6V8z" fill="white" />
            </svg>
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-[12px] font-bold text-white">Payment Hub EE</p>
              <p className="text-[10px] text-slate-500">Operations Platform</p>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
          {visible.map((m) => (
            <NavItemRow key={m.id} module={m} collapsed={collapsed} />
          ))}
        </nav>

        {/* User footer */}
        {!collapsed && user && (
          <div className="border-t border-slate-800 px-3 py-3">
            <p className="truncate text-[11px] font-semibold text-slate-300">{user.username}</p>
            {roles[0] && (
              <p className="truncate text-[10px] text-slate-500">{roles[0]}</p>
            )}
          </div>
        )}

        {/* Sign out */}
        <div className="border-t border-slate-800 p-2">
          {collapsed ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={handleSignOut}
                  className="flex w-full items-center justify-center rounded-md py-2 text-slate-500 transition-colors hover:bg-slate-800 hover:text-slate-300"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right" className="text-xs">Sign out</TooltipContent>
            </Tooltip>
          ) : (
            <button
              onClick={handleSignOut}
              className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-[13px] text-slate-500 transition-colors hover:bg-slate-800 hover:text-slate-300"
            >
              <LogOut className="h-4 w-4 flex-shrink-0" />
              <span>Sign Out</span>
            </button>
          )}
        </div>

        {/* Collapse toggle */}
        <button
          onClick={() => onCollapse(!collapsed)}
          className="absolute -right-3 top-[60px] z-10 flex h-6 w-6 items-center justify-center rounded-full border border-slate-700 bg-[#1a2332] text-slate-500 shadow-md transition-colors hover:bg-slate-800 hover:text-slate-300"
        >
          {collapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronLeft className="h-3 w-3" />}
        </button>
      </aside>
    </TooltipProvider>
  )
}
