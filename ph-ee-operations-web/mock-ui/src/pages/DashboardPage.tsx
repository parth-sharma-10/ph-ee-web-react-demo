import { useNavigate } from "react-router-dom"
import {
  Layers,
  Ticket,
  Map,
  ArrowRight,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
} from "lucide-react"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RTooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts"
import { useBatches } from "@/features/payment-hub/hooks/useBatches"
import { useTransfers } from "@/features/payment-hub/hooks/useTransfers"
import { useVouchers } from "@/features/vouchers/hooks/useVouchers"
import { useAccounts } from "@/features/account-mapper/hooks/useAccounts"
import { useAuthStore } from "@/shared/lib/auth/store"
import { env } from "@/shared/lib/env"
import { cn } from "@/lib/utils"
import type { BatchData, Transfer } from "@/entities/types"

interface ModuleCardProps {
  title: string
  description: string
  icon: React.ElementType
  iconBg: string
  iconColor: string
  stats: { label: string; value: number; color: string }[]
  href: string
  loading?: boolean
  error?: boolean
}

function ModuleCard({
  title, description, icon: Icon, iconBg, iconColor, stats, href, loading, error,
}: ModuleCardProps) {
  const navigate = useNavigate()
  return (
    <div
      onClick={() => navigate(href)}
      className="group flex cursor-pointer flex-col rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:border-blue-200 hover:shadow-md"
    >
      <div className="flex items-start justify-between">
        <div className={cn("flex h-11 w-11 items-center justify-center rounded-xl", iconBg)}>
          <Icon className={cn("h-5 w-5", iconColor)} />
        </div>
        <ArrowRight className="h-4 w-4 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-400" />
      </div>
      <div className="mt-4">
        <h3 className="text-[15px] font-semibold text-slate-800">{title}</h3>
        <p className="mt-1 text-[12px] leading-relaxed text-slate-400">{description}</p>
      </div>
      <div className="mt-5 flex items-center gap-4 border-t border-slate-100 pt-4">
        {error ? (
          <div className="flex items-center gap-1.5 text-[11px] text-red-500">
            <AlertCircle className="h-3 w-3" /> Backend unreachable
          </div>
        ) : loading ? (
          <span className="text-[11px] text-slate-400">Loading…</span>
        ) : (
          stats.map((s) => (
            <div key={s.label} className="flex items-center gap-1.5">
              <span className={cn("text-[18px] font-bold tabular-nums", s.color)}>{s.value}</span>
              <span className="text-[11px] text-slate-400">{s.label}</span>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

function deriveBatchStatus(b: BatchData): string {
  if (b.failed > 0 && b.completed === 0 && b.ongoing === 0) return "FAILED"
  if (b.completed === b.totalTransactions && b.totalTransactions > 0) return "COMPLETED"
  if (b.failed > 0 && b.completed > 0) return "PARTIAL"
  if (b.ongoing > 0) return "PROCESSING"
  return "PENDING"
}

const PIE_COLORS = ["#10b981", "#3b82f6", "#f59e0b", "#ef4444", "#94a3b8"]

export function DashboardPage() {
  const tenant = useAuthStore((s) => s.tenant)
  const user = useAuthStore((s) => s.user)
  const roles = useAuthStore((s) => s.roles)

  const batchesQuery   = useBatches({ page: 0, size: 50, sortOrder: "DESC", orderBy: "id" })
  const transfersQuery = useTransfers({ page: 0, size: 100 })
  const vouchersQuery  = useVouchers({ page: 0, size: 50 })
  const accountsQuery  = useAccounts({ page: 0, pageSize: 50 })

  const batches = batchesQuery.data?.data ?? []
  const transfers = transfersQuery.data?.content ?? []
  const vouchers = vouchersQuery.data?.content ?? []
  const accounts = accountsQuery.data?.content ?? []

  // Derive batch status counts
  const batchStats = batches.reduce(
    (acc, b) => {
      const s = deriveBatchStatus(b)
      acc[s] = (acc[s] ?? 0) + 1
      return acc
    },
    {} as Record<string, number>
  )

  const transferStats = transfers.reduce(
    (acc: Record<string, number>, t: Transfer) => {
      const s = (t.status ?? "UNKNOWN").toUpperCase()
      acc[s] = (acc[s] ?? 0) + 1
      return acc
    },
    {} as Record<string, number>
  )

  // Recharts data
  const batchVolumeData = batches.slice(0, 10).reverse().map((b) => ({
    name: b.batchId.slice(-6),
    completed: b.completed,
    failed: b.failed,
    ongoing: b.ongoing,
  }))

  const transferStatusData = Object.entries(transferStats).map(([k, v]) => ({
    name: k,
    value: v,
  }))

  const role = roles[0] ?? "Operations User"
  const username = user?.username ?? "Operator"

  return (
    <div className="p-6 space-y-6">
      {/* Welcome */}
      <div>
        <h1 className="text-[22px] font-bold text-slate-900">Welcome to Payment Hub EE</h1>
        <p className="mt-1 text-[13px] text-slate-500">
          {username} · {tenant} · {role}
        </p>
      </div>

      {/* Module cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <ModuleCard
          title="Payment Hub"
          description="Manage batch disbursements, monitor individual transfers, and track payment rails."
          icon={Layers}
          iconBg="bg-blue-50"
          iconColor="text-blue-600"
          href="/app/batches"
          loading={batchesQuery.isLoading}
          error={batchesQuery.isError}
          stats={[
            { label: "completed",  value: batchStats.COMPLETED  ?? 0, color: "text-emerald-600" },
            { label: "processing", value: batchStats.PROCESSING ?? 0, color: "text-blue-600" },
            { label: "failed",     value: batchStats.FAILED     ?? 0, color: "text-red-500" },
          ]}
        />
        <ModuleCard
          title="Vouchers"
          description="Issue, track and validate G2P payment vouchers. Manage bulk imports."
          icon={Ticket}
          iconBg="bg-violet-50"
          iconColor="text-violet-600"
          href="/app/vouchers"
          loading={vouchersQuery.isLoading}
          error={vouchersQuery.isError}
          stats={[
            { label: "total",   value: vouchersQuery.data?.totalElements ?? 0, color: "text-violet-600" },
            { label: "loaded",  value: vouchers.length,                       color: "text-slate-700" },
          ]}
        />
        <ModuleCard
          title="Account Mapper"
          description="Map functional IDs to financial addresses. Manage beneficiary records."
          icon={Map}
          iconBg="bg-amber-50"
          iconColor="text-amber-600"
          href="/app/account-mapper"
          loading={accountsQuery.isLoading}
          error={accountsQuery.isError}
          stats={[
            { label: "mapped", value: accountsQuery.data?.totalElements ?? 0, color: "text-emerald-600" },
            { label: "loaded", value: accounts.length,                       color: "text-slate-700" },
          ]}
        />
      </div>

      {/* Charts */}
      {(batches.length > 0 || transfers.length > 0) && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Batch volume */}
          {batches.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-[14px] font-semibold text-slate-800 mb-3">
                Recent Batch Volume
              </h3>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={batchVolumeData}>
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                  <YAxis tick={{ fontSize: 10 }} stroke="#94a3b8" />
                  <RTooltip wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="completed" stackId="a" fill="#10b981" />
                  <Bar dataKey="ongoing"   stackId="a" fill="#3b82f6" />
                  <Bar dataKey="failed"    stackId="a" fill="#ef4444" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Transfer status pie */}
          {transferStatusData.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-[14px] font-semibold text-slate-800 mb-3">
                Transfer Status Distribution
              </h3>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={transferStatusData}
                    dataKey="value"
                    cx="50%"
                    cy="50%"
                    outerRadius={70}
                    label={(props: { name?: string; value?: number }) =>
                      `${props.name ?? ""}: ${props.value ?? 0}`
                    }
                  >
                    {transferStatusData.map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <RTooltip wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      {/* Recent transfers strip */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-[14px] font-semibold text-slate-800">Transfer Summary</h2>
        </div>
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "Completed",  value: transferStats.COMPLETED  ?? 0, icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-50" },
            { label: "Processing", value: transferStats.IN_PROGRESS ?? transferStats.PROCESSING ?? 0, icon: Clock, color: "text-blue-600", bg: "bg-blue-50" },
            { label: "Failed",     value: transferStats.FAILED      ?? 0, icon: XCircle,   color: "text-red-600",   bg: "bg-red-50" },
          ].map((s) => {
            const Icon = s.icon
            return (
              <div key={s.label} className="flex items-center gap-3 rounded-lg border border-slate-100 px-4 py-3">
                <div className={cn("flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg", s.bg)}>
                  <Icon className={cn("h-4 w-4", s.color)} />
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{s.label}</p>
                  <p className={cn("text-lg font-bold", s.color)}>{s.value}</p>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Grafana embed */}
      {env.grafana.url && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-[14px] font-semibold text-slate-800 mb-3">Operations Dashboard</h3>
          <iframe
            src={env.grafana.url}
            title="Grafana"
            className="w-full rounded-lg border border-slate-200"
            style={{ height: 500 }}
          />
        </div>
      )}
    </div>
  )
}
