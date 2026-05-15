import { AlertCircle, CheckCircle2, HelpCircle, XCircle } from "lucide-react"
import { cn } from "@/lib/utils"
import type { HealthStatus, ServiceProbeResult } from "@/entities/types"
import type { ServiceDefinition } from "@/features/health/services"

function statusVisual(status: HealthStatus) {
  switch (status) {
    case "UP":
      return { icon: CheckCircle2, dot: "bg-emerald-500", ring: "ring-emerald-200", text: "text-emerald-700", label: "Up" }
    case "DOWN":
      return { icon: XCircle, dot: "bg-red-500", ring: "ring-red-200", text: "text-red-700", label: "Down" }
    case "OUT_OF_SERVICE":
      return { icon: AlertCircle, dot: "bg-amber-500", ring: "ring-amber-200", text: "text-amber-700", label: "Out of service" }
    default:
      return { icon: HelpCircle, dot: "bg-slate-400", ring: "ring-slate-200", text: "text-slate-600", label: "Unknown" }
  }
}

function fmtLatency(ms: number): string {
  if (ms < 1000) return `${ms} ms`
  return `${(ms / 1000).toFixed(2)} s`
}

interface HealthCardProps {
  service: ServiceDefinition
  result: ServiceProbeResult | undefined
  loading: boolean
  onClick: () => void
}

export function HealthCard({ service, result, loading, onClick }: HealthCardProps) {
  const status: HealthStatus = result?.status ?? "UNKNOWN"
  const v = statusVisual(status)
  const Icon = v.icon

  const components = result?.body?.components
  const componentNames = components ? Object.keys(components) : []

  return (
    <button
      onClick={onClick}
      disabled={loading && !result}
      className={cn(
        "group flex w-full flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 text-left shadow-sm transition-all",
        "hover:border-slate-300 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-blue-200",
        loading && !result && "animate-pulse opacity-60"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className={cn("h-2 w-2 rounded-full ring-2", v.dot, v.ring)} />
            <p className="truncate text-[13px] font-semibold text-slate-800">{service.name}</p>
          </div>
          <p className="mt-0.5 truncate text-[11px] text-slate-400">{service.description}</p>
        </div>
        <Icon className={cn("h-4 w-4 flex-shrink-0", v.text)} />
      </div>

      <div className="flex items-center justify-between text-[11px]">
        <span className={cn("font-semibold uppercase tracking-wider", v.text)}>{v.label}</span>
        <span className="text-slate-400 tabular-nums">
          {result ? fmtLatency(result.latencyMs) : "—"}
        </span>
      </div>

      {result?.error && (
        <p className="truncate font-mono text-[10px] text-red-600" title={result.error}>
          {result.error}
        </p>
      )}

      {componentNames.length > 0 && (
        <div className="flex flex-wrap gap-1 border-t border-slate-100 pt-2">
          {componentNames.slice(0, 6).map((name) => {
            const cs = components?.[name]?.status ?? "UNKNOWN"
            const cv = statusVisual(cs)
            return (
              <span
                key={name}
                className="inline-flex items-center gap-1 rounded bg-slate-50 px-1.5 py-0.5 text-[10px] text-slate-600"
                title={`${name}: ${cs}`}
              >
                <span className={cn("h-1.5 w-1.5 rounded-full", cv.dot)} />
                {name}
              </span>
            )
          })}
          {componentNames.length > 6 && (
            <span className="text-[10px] text-slate-400">+{componentNames.length - 6}</span>
          )}
        </div>
      )}
    </button>
  )
}
