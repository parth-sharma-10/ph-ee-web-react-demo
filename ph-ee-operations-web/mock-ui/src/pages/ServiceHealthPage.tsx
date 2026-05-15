import { useMemo, useState } from "react"
import { RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { HealthCard } from "@/features/health/components/HealthCard"
import { HealthDetailModal } from "@/features/health/components/HealthDetailModal"
import { useHealthProbes, useServiceRegistry } from "@/features/health/hooks"
import type { HealthStatus, ServiceProbeResult } from "@/entities/types"
import type { ServiceDefinition, ServiceGroup } from "@/features/health/services"
import { cn } from "@/lib/utils"

const GROUP_ORDER: ServiceGroup[] = ["Application", "Workflow", "Infrastructure"]

export function ServiceHealthPage() {
  const services = useServiceRegistry()
  const query = useHealthProbes()
  const [selected, setSelected] = useState<ServiceDefinition | null>(null)

  const resultsById = useMemo(() => {
    const map: Record<string, ServiceProbeResult> = {}
    for (const r of query.data ?? []) map[r.serviceId] = r
    return map
  }, [query.data])

  const counts = useMemo(() => {
    const c: Record<HealthStatus, number> = { UP: 0, DOWN: 0, OUT_OF_SERVICE: 0, UNKNOWN: 0 }
    for (const s of services) {
      const r = resultsById[s.id]
      c[r?.status ?? "UNKNOWN"]++
    }
    return c
  }, [services, resultsById])

  const overall: HealthStatus = counts.DOWN > 0 ? "DOWN"
    : counts.UNKNOWN === services.length ? "UNKNOWN"
    : counts.OUT_OF_SERVICE > 0 ? "OUT_OF_SERVICE"
    : "UP"

  const grouped = useMemo(() => {
    const m = new Map<ServiceGroup, ServiceDefinition[]>()
    for (const s of services) {
      const list = m.get(s.group) ?? []
      list.push(s)
      m.set(s.group, list)
    }
    return m
  }, [services])

  const lastChecked = query.dataUpdatedAt
    ? new Date(query.dataUpdatedAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false })
    : null

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="border-b border-slate-200 bg-white px-6 py-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-[18px] font-semibold text-slate-800">Service Health</h1>
            <p className="mt-0.5 text-[12px] text-slate-400">
              Live actuator probes across Payment Hub EE backend services.
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-slate-400">
            <OverallPill status={overall} />
            <span>{lastChecked ? `Last checked ${lastChecked}` : "Never checked"}</span>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 px-2 text-slate-400 hover:text-slate-600"
              onClick={() => query.refetch()}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${query.isFetching ? "animate-spin" : ""}`} />
            </Button>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50 px-6 py-3">
        <Metric label="Up"             value={counts.UP}              tone="emerald" />
        <Metric label="Down"           value={counts.DOWN}            tone="red" />
        <Metric label="Out of service" value={counts.OUT_OF_SERVICE} tone="amber" />
        <Metric label="Unknown"        value={counts.UNKNOWN}         tone="slate" />
        <span className="ml-auto text-[11px] text-slate-400">
          {query.isFetching ? "Refreshing…" : "Auto-refresh 10s"}
        </span>
      </div>

      <div className="flex-1 overflow-auto px-6 py-5">
        {GROUP_ORDER.map((group) => {
          const list = grouped.get(group)
          if (!list || list.length === 0) return null
          return (
            <section key={group} className="mb-6 last:mb-0">
              <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                {group}
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((s) => (
                  <HealthCard
                    key={s.id}
                    service={s}
                    result={resultsById[s.id]}
                    loading={query.isLoading}
                    onClick={() => setSelected(s)}
                  />
                ))}
              </div>
            </section>
          )
        })}
      </div>

      {selected && (
        <HealthDetailModal
          service={selected}
          result={resultsById[selected.id]}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  )
}

function OverallPill({ status }: { status: HealthStatus }) {
  const cls = {
    UP: "bg-emerald-50 text-emerald-700 border-emerald-200",
    DOWN: "bg-red-50 text-red-700 border-red-200",
    OUT_OF_SERVICE: "bg-amber-50 text-amber-700 border-amber-200",
    UNKNOWN: "bg-slate-100 text-slate-600 border-slate-200",
  }[status]
  const label = {
    UP: "All systems healthy",
    DOWN: "Outage detected",
    OUT_OF_SERVICE: "Degraded",
    UNKNOWN: "Status unknown",
  }[status]
  return (
    <span className={cn("rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider", cls)}>
      {label}
    </span>
  )
}

function Metric({ label, value, tone }: { label: string; value: number; tone: "emerald" | "red" | "amber" | "slate" }) {
  const toneClass = {
    emerald: "text-emerald-600 bg-emerald-50 border-emerald-100",
    red:     "text-red-600 bg-red-50 border-red-100",
    amber:   "text-amber-600 bg-amber-50 border-amber-100",
    slate:   "text-slate-600 bg-slate-100 border-slate-200",
  }[tone]
  return (
    <div className={`flex items-baseline gap-2 rounded-md border px-3 py-1.5 ${toneClass}`}>
      <span className="text-[18px] font-semibold tabular-nums">{value}</span>
      <span className="text-[10px] font-semibold uppercase tracking-wider opacity-80">{label}</span>
    </div>
  )
}
