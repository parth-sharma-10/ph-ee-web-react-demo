import { useMemo } from "react"
import { CheckCircle2, ExternalLink, XCircle, AlertCircle, HelpCircle } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import type { HealthComponent, HealthStatus, ServiceProbeResult } from "@/entities/types"
import type { ServiceDefinition } from "@/features/health/services"
import { cn } from "@/lib/utils"

function statusIcon(status: HealthStatus) {
  switch (status) {
    case "UP": return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
    case "DOWN": return <XCircle className="h-3.5 w-3.5 text-red-500" />
    case "OUT_OF_SERVICE": return <AlertCircle className="h-3.5 w-3.5 text-amber-500" />
    default: return <HelpCircle className="h-3.5 w-3.5 text-slate-400" />
  }
}

function ComponentRow({ name, comp, depth = 0 }: { name: string; comp: HealthComponent; depth?: number }) {
  const details = comp.details ? Object.entries(comp.details) : []
  const children = comp.components ? Object.entries(comp.components) : []
  return (
    <div className="py-1">
      <div
        className="flex items-center gap-2"
        style={{ paddingLeft: depth * 14 }}
      >
        {statusIcon(comp.status)}
        <span className="font-mono text-[11px] font-semibold text-slate-700">{name}</span>
        <span className={cn(
          "rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider",
          comp.status === "UP" && "bg-emerald-50 text-emerald-700",
          comp.status === "DOWN" && "bg-red-50 text-red-700",
          comp.status === "OUT_OF_SERVICE" && "bg-amber-50 text-amber-700",
          comp.status === "UNKNOWN" && "bg-slate-100 text-slate-600",
        )}>
          {comp.status}
        </span>
      </div>
      {details.length > 0 && (
        <dl className="mt-1 grid grid-cols-2 gap-x-4 gap-y-0.5" style={{ paddingLeft: depth * 14 + 22 }}>
          {details.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-[10px] uppercase tracking-wider text-slate-400">{k}</dt>
              <dd className="truncate font-mono text-[10px] text-slate-600" title={String(v)}>
                {typeof v === "object" ? JSON.stringify(v) : String(v)}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {children.map(([childName, childComp]) => (
        <ComponentRow key={childName} name={childName} comp={childComp} depth={depth + 1} />
      ))}
    </div>
  )
}

interface Props {
  service: ServiceDefinition
  result: ServiceProbeResult | undefined
  onClose: () => void
}

export function HealthDetailModal({ service, result, onClose }: Props) {
  const json = useMemo(() => (result?.body ? JSON.stringify(result.body, null, 2) : ""), [result])
  const components = result?.body?.components ?? {}
  const compEntries = Object.entries(components)

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto p-0">
        <DialogHeader>
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <DialogTitle className="truncate">{service.name}</DialogTitle>
              <p className="mt-0.5 truncate text-[11px] text-slate-400">{service.description}</p>
            </div>
            <a
              href={service.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 rounded px-2 py-1 text-[11px] text-blue-600 hover:bg-blue-50"
              title="Open health endpoint"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Open</span>
            </a>
          </div>
        </DialogHeader>

        <div className="border-b border-slate-100 px-6 py-4">
          <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Probe</h3>
          <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-[12px]">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-400">URL</p>
              <p className="truncate font-mono text-[11px] text-slate-700" title={service.url}>{service.url}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-400">Group</p>
              <p className="text-[11px] text-slate-700">{service.group}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-400">Status</p>
              <div className="flex items-center gap-1.5 text-[12px] font-semibold text-slate-700">
                {statusIcon(result?.status ?? "UNKNOWN")}
                {result?.status ?? "UNKNOWN"}
              </div>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-400">Latency</p>
              <p className="font-mono text-[11px] text-slate-700">
                {result ? `${result.latencyMs} ms` : "—"}
              </p>
            </div>
            {result?.error && (
              <div className="col-span-2">
                <p className="text-[10px] uppercase tracking-wider text-red-500">Error</p>
                <p className="font-mono text-[11px] text-red-700">{result.error}</p>
              </div>
            )}
          </div>
        </div>

        {compEntries.length > 0 && (
          <div className="border-b border-slate-100 px-6 py-4">
            <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Components</h3>
            <div>
              {compEntries.map(([name, comp]) => (
                <ComponentRow key={name} name={name} comp={comp} />
              ))}
            </div>
          </div>
        )}

        {json && (
          <div className="px-6 py-4">
            <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Raw response</h3>
            <pre className="max-h-[200px] overflow-auto rounded border border-slate-200 bg-slate-50 p-3 font-mono text-[10px] text-slate-700">
              {json}
            </pre>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
