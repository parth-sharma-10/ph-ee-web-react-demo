import { AlertCircle, CheckCircle2, Clock, XCircle } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { StatusBadge } from "@/components/StatusBadge"
import { useFlowNodes, useIncidents, useProcessInstance, useVariables } from "@/features/workflow/hooks/useWorkflow"
import type { FlowNodeInstance, FlowNodeState, ProcessInstance, WorkflowIncident, WorkflowVariable } from "@/entities/types"
import { cn } from "@/lib/utils"

function fmt(iso: string | null | undefined): string {
  if (!iso) return "—"
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString("en-US", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
  })
}

function duration(start: string, end?: string | null): string {
  if (!end) return "—"
  const ms = new Date(end).getTime() - new Date(start).getTime()
  if (!Number.isFinite(ms) || ms < 0) return "—"
  if (ms < 1000) return `${ms} ms`
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)} s`
  return `${Math.floor(ms / 60_000)}m ${Math.floor((ms % 60_000) / 1000)}s`
}

function flowNodeIcon(state: FlowNodeState, incident: boolean) {
  if (incident) return <AlertCircle className="h-3.5 w-3.5 text-red-500" />
  if (state === "ACTIVE") return <Clock className="h-3.5 w-3.5 text-blue-500" />
  if (state === "COMPLETED") return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
  return <XCircle className="h-3.5 w-3.5 text-slate-400" />
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-slate-100 px-6 py-4 last:border-b-0">
      <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{title}</h3>
      {children}
    </div>
  )
}

function InfoGrid({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-2">
      {rows.map(([k, v], i) => (
        <div key={i} className="min-w-0">
          <p className="text-[10px] uppercase tracking-wider text-slate-400">{k}</p>
          <div className="mt-0.5 truncate text-[12px] font-medium text-slate-700">{v ?? "—"}</div>
        </div>
      ))}
    </div>
  )
}

function Timeline({ nodes }: { nodes: FlowNodeInstance[] }) {
  if (nodes.length === 0) {
    return <p className="text-[12px] text-slate-400">No flow node activity yet.</p>
  }
  return (
    <ol className="space-y-2">
      {nodes.map((n, idx) => (
        <li key={n.key} className="flex items-start gap-3">
          <div className="relative flex flex-col items-center">
            <div className="flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white">
              {flowNodeIcon(n.state, n.incident)}
            </div>
            {idx < nodes.length - 1 && (
              <div className="mt-0.5 h-7 w-px bg-slate-200" />
            )}
          </div>
          <div className="min-w-0 flex-1 pb-1">
            <div className="flex items-center gap-2">
              <p className="truncate text-[12px] font-semibold text-slate-700">
                {n.flowNodeName || n.flowNodeId}
              </p>
              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-slate-500">
                {n.type}
              </span>
              <StatusBadge status={n.state} />
              {n.incident && (
                <span className="rounded bg-red-100 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-red-700">
                  Incident
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">
              {fmt(n.startDate)} → {fmt(n.endDate)} <span className="ml-1.5 text-slate-300">·</span>{" "}
              <span className="text-slate-500">{duration(n.startDate, n.endDate)}</span>
            </p>
          </div>
        </li>
      ))}
    </ol>
  )
}

function VariablesTable({ vars }: { vars: WorkflowVariable[] }) {
  if (vars.length === 0) return <p className="text-[12px] text-slate-400">No variables set.</p>
  return (
    <div className="overflow-hidden rounded border border-slate-200">
      <table className="w-full text-[11px]">
        <thead className="bg-slate-50 text-left text-[10px] uppercase tracking-wider text-slate-500">
          <tr>
            <th className="px-3 py-1.5 font-semibold">Name</th>
            <th className="px-3 py-1.5 font-semibold">Value</th>
          </tr>
        </thead>
        <tbody>
          {vars.map((v) => (
            <tr key={v.key} className="border-t border-slate-100">
              <td className="px-3 py-1.5 font-mono text-slate-700">{v.name}</td>
              <td className="px-3 py-1.5 font-mono text-slate-600">
                <span className="block break-all">{v.value}</span>
                {v.truncated && (
                  <span className="text-[9px] uppercase tracking-wider text-amber-600">truncated</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function IncidentList({ incidents }: { incidents: WorkflowIncident[] }) {
  if (incidents.length === 0) return null
  return (
    <ul className="space-y-2">
      {incidents.map((i) => (
        <li key={i.key} className="rounded-md border border-red-200 bg-red-50 p-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-3.5 w-3.5 text-red-500" />
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-red-700">
              {i.type}
            </span>
            <StatusBadge status={i.state} />
          </div>
          <p className="mt-1.5 text-[12px] text-red-700">{i.message}</p>
          <p className="mt-1 text-[10px] text-red-500">
            Flow node <span className="font-mono">{i.flowNodeId}</span> · {fmt(i.creationTime)}
          </p>
        </li>
      ))}
    </ul>
  )
}

export function WorkflowDetailModal({
  instance,
  onClose,
}: {
  instance: ProcessInstance
  onClose: () => void
}) {
  // Detail query keeps the header live; list queries fan out underneath.
  const inst = useProcessInstance(instance.key)
  const flow = useFlowNodes(instance.key)
  const vars = useVariables(instance.key)
  const incs = useIncidents(instance.key)

  const cur = inst.data ?? instance

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className={cn("max-w-3xl max-h-[85vh] overflow-y-auto p-0")}>
        <DialogHeader>
          <div className="flex items-center gap-3">
            <DialogTitle className="text-[15px] font-semibold text-slate-800">
              {cur.bpmnProcessId}
            </DialogTitle>
            <StatusBadge status={cur.state} />
            {cur.incident && (
              <span className="rounded bg-red-100 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-red-700">
                Has incident
              </span>
            )}
          </div>
          <p className="mt-1 font-mono text-[11px] text-slate-400">key: {cur.key}</p>
        </DialogHeader>

        <Section title="Instance">
          <InfoGrid
            rows={[
              ["Process Key", <span className="font-mono">{cur.key}</span>],
              ["Definition Key", <span className="font-mono">{cur.processDefinitionKey}</span>],
              ["Version", String(cur.processVersion)],
              ["Tenant", cur.tenantId ?? "—"],
              ["Started", fmt(cur.startDate)],
              ["Ended", fmt(cur.endDate)],
              ["Parent Process", cur.parentKey ? <span className="font-mono">{cur.parentKey}</span> : "—"],
              ["Duration", duration(cur.startDate, cur.endDate)],
            ]}
          />
        </Section>

        <Section title="Timeline">
          {flow.isLoading ? (
            <p className="text-[12px] text-slate-400">Loading flow nodes…</p>
          ) : flow.isError ? (
            <p className="text-[12px] text-red-500">Could not load flow nodes: {(flow.error as Error)?.message}</p>
          ) : (
            <Timeline nodes={flow.data?.items ?? []} />
          )}
        </Section>

        <Section title="Variables">
          {vars.isLoading ? (
            <p className="text-[12px] text-slate-400">Loading variables…</p>
          ) : vars.isError ? (
            <p className="text-[12px] text-red-500">Could not load variables: {(vars.error as Error)?.message}</p>
          ) : (
            <VariablesTable vars={vars.data?.items ?? []} />
          )}
        </Section>

        {((incs.data?.items?.length ?? 0) > 0) && (
          <Section title="Incidents">
            <IncidentList incidents={incs.data?.items ?? []} />
          </Section>
        )}
      </DialogContent>
    </Dialog>
  )
}
