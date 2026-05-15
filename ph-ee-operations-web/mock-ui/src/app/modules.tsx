// ────────────────────────────────────────────────────────────────────────────
// Module Registry
//
// Single source of truth for which features the operations app exposes, where
// they appear in the sidebar, and which roles can reach them. App.tsx derives
// routes from this list; Sidebar.tsx derives nav items.
//
// To add a feature: append an entry here. No edits to App.tsx or Sidebar.tsx
// needed. This is the "configuration-driven, modular architecture" the
// proposal calls for — without becoming a plugin framework.
// ────────────────────────────────────────────────────────────────────────────
import { lazy, type ComponentType, type LazyExoticComponent } from "react"
import {
  LayoutDashboard,
  Layers,
  Ticket,
  Users,
  Settings,
  Map,
  ScrollText,
  ShieldCheck,
  Workflow,
  HeartPulse,
  type LucideIcon,
} from "lucide-react"
import { ADMIN_ROLES } from "@/features/auth/roles"

export interface AppModule {
  id: string
  enabled: boolean
  /** Relative path under /app (no leading slash). */
  path: string
  Component: LazyExoticComponent<ComponentType>
  /** Route-level RBAC. Empty = any authenticated user. Enforced by ProtectedRoute. */
  routeRoles?: string[]
  /** Sidebar entry. Omit to register a route without a sidebar item. */
  sidebar?: {
    label: string
    icon: LucideIcon
    order: number
    /**
     * Role gate for sidebar visibility. Defaults to `routeRoles`.
     * If empty/undefined: always visible (when authenticated).
     */
    anyOf?: string[]
  }
}

// Lazy chunks — drops initial bundle weight, same pattern App.tsx used inline.
const DashboardPage     = lazy(() => import("@/pages/DashboardPage").then(m => ({ default: m.DashboardPage })))
const BatchesPage       = lazy(() => import("@/pages/BatchesPage").then(m => ({ default: m.BatchesPage })))
const TransfersPage     = lazy(() => import("@/pages/TransfersPage").then(m => ({ default: m.TransfersPage })))
const VouchersPage      = lazy(() => import("@/pages/VouchersPage").then(m => ({ default: m.VouchersPage })))
const AccountMapperPage = lazy(() => import("@/pages/AccountMapperPage").then(m => ({ default: m.AccountMapperPage })))
const AuditPage         = lazy(() => import("@/pages/AuditPage").then(m => ({ default: m.AuditPage })))
const TasksPage         = lazy(() => import("@/pages/TasksPage").then(m => ({ default: m.TasksPage })))
const UsersPage         = lazy(() => import("@/pages/UsersPage").then(m => ({ default: m.UsersPage })))
const ConfigurationPage = lazy(() => import("@/pages/ConfigurationPage").then(m => ({ default: m.ConfigurationPage })))
const WorkflowMonitorPage   = lazy(() => import("@/pages/WorkflowMonitorPage").then(m => ({ default: m.WorkflowMonitorPage })))
const ServiceHealthPage     = lazy(() => import("@/pages/ServiceHealthPage").then(m => ({ default: m.ServiceHealthPage })))
const BatchSubBatchesPage   = lazy(() => import("@/pages/BatchSubBatchesPage").then(m => ({ default: m.BatchSubBatchesPage })))
const SubBatchTransfersPage = lazy(() => import("@/pages/SubBatchTransfersPage").then(m => ({ default: m.SubBatchTransfersPage })))

export const APP_MODULES: AppModule[] = [
  {
    id: "dashboard",
    enabled: true,
    path: "dashboard",
    Component: DashboardPage,
    sidebar: { label: "Dashboard", icon: LayoutDashboard, order: 10 },
  },
  {
    id: "payment-hub",
    enabled: true,
    path: "batches",
    Component: BatchesPage,
    sidebar: { label: "Batch Payments", icon: Layers, order: 20 },
  },
  {
    id: "transfers",
    enabled: true,
    path: "transfers",
    Component: TransfersPage,
    // No sidebar — reached via batch drill-down per proposal's flow.
  },
  {
    id: "batch-sub-batches",
    enabled: true,
    path: "batches/:batchId",
    Component: BatchSubBatchesPage,
    // Drilldown step 1 of 2 — no sidebar; navigated to from BatchesPage row click.
  },
  {
    id: "sub-batch-transfers",
    enabled: true,
    path: "batches/:batchId/sub/:subBatchId",
    Component: SubBatchTransfersPage,
    // Drilldown step 2 of 2 — transfers tied to a specific sub-batch.
  },
  {
    id: "workflow-monitor",
    enabled: true,
    path: "workflows",
    Component: WorkflowMonitorPage,
    sidebar: { label: "Workflow Monitor", icon: Workflow, order: 25 },
  },
  {
    id: "service-health",
    enabled: true,
    path: "health",
    Component: ServiceHealthPage,
    sidebar: { label: "Service Health", icon: HeartPulse, order: 55 },
  },
  {
    id: "vouchers",
    enabled: true,
    path: "vouchers",
    Component: VouchersPage,
    sidebar: { label: "Vouchers", icon: Ticket, order: 30 },
  },
  {
    id: "account-mapper",
    enabled: true,
    path: "account-mapper",
    Component: AccountMapperPage,
    sidebar: { label: "Account Management", icon: Map, order: 40 },
  },
  {
    id: "audit",
    enabled: true,
    path: "audit",
    Component: AuditPage,
    sidebar: { label: "Audit Trails", icon: ScrollText, order: 50 },
  },
  {
    id: "tasks",
    enabled: true,
    path: "tasks",
    Component: TasksPage,
    // Route + sidebar both admin-gated. This closes the proposal-flagged gap
    // where the Angular app hid items without protecting their URLs.
    routeRoles: ADMIN_ROLES,
    sidebar: { label: "Approval Queue", icon: ShieldCheck, order: 60 },
  },
  {
    id: "users",
    enabled: true,
    path: "users",
    Component: UsersPage,
    routeRoles: ADMIN_ROLES,
    sidebar: { label: "User Management", icon: Users, order: 70 },
  },
  {
    id: "configuration",
    enabled: true,
    path: "config",
    Component: ConfigurationPage,
    routeRoles: ADMIN_ROLES,
    sidebar: { label: "Settings", icon: Settings, order: 80 },
  },
]

/** Modules that should appear in the sidebar for the given user roles. */
export function sidebarModulesFor(userRoles: string[], oauthEnabled: boolean): AppModule[] {
  return APP_MODULES
    .filter((m) => m.enabled && m.sidebar)
    .filter((m) => {
      // When OAuth is off (demo mode) every sidebar item is visible.
      if (!oauthEnabled) return true
      const gate = m.sidebar?.anyOf ?? m.routeRoles
      if (!gate || gate.length === 0) return true
      return gate.some((r) => userRoles.includes(r))
    })
    .sort((a, b) => (a.sidebar!.order - b.sidebar!.order))
}
