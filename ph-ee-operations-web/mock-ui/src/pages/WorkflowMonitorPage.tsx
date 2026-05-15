import { useMemo, useState } from "react"
import { AlertCircle, RefreshCw, Search } from "lucide-react"
import { type ColumnDef } from "@tanstack/react-table"
import { useIncidents, useProcessInstances } from "@/features/workflow/hooks/useWorkflow"
import { WorkflowDetailModal } from "@/features/workflow/components/WorkflowDetailModal"
import { DataTable } from "@/shared/ui/DataTable"
import { StatusBadge } from "@/components/StatusBadge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { ProcessInstance, WorkflowState } from "@/entities/types"

const PAGE_SIZE = 50

const STATE_OPTIONS: { value: "ALL" | WorkflowState; label: string }[] = [
  { value: "ALL",       label: "All states" },
  { value: "ACTIVE",    label: "Active" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELED",  label: "Canceled" },
]

function fmt(iso: string | null | undefined): string {
  if (!iso) return "—"
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString("en-US", {
    day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
  })
}

function duration(start: string, end?: string | null): string {
  const t1 = new Date(start).getTime()
  const t2 = end ? new Date(end).getTime() : Date.now()
  const ms = t2 - t1
  if (!Number.isFinite(ms) || ms < 0) return "—"
  if (ms < 1000) return `${ms} ms`
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)} s`
  if (ms < 3_600_000) return `${Math.floor(ms / 60_000)}m ${Math.floor((ms % 60_000) / 1000)}s`
  return `${Math.floor(ms / 3_600_000)}h ${Math.floor((ms % 3_600_000) / 60_000)}m`
}

export function WorkflowMonitorPage() {
  const [stateFilter, setStateFilter] = useState<"ALL" | WorkflowState>("ALL")
  const [search, setSearch]           = useState("")
  const [selected, setSelected]       = useState<ProcessInstance | null>(null)

  const query = useProcessInstances({
    state: stateFilter === "ALL" ? undefined : stateFilter,
    size: PAGE_SIZE,
  })
  const incidents = useIncidents()

  const rows = query.data?.items ?? []
  const filtered = useMemo(() => {
    if (!search.trim()) return rows
    const q = search.toLowerCase()
    return rows.filter((r) =>
      r.bpmnProcessId.toLowerCase().includes(q) ||
      String(r.key).includes(q) ||
      String(r.processDefinitionKey).includes(q)
    )
  }, [rows, search])

  const counts = useMemo(() => {
    const c = { ACTIVE: 0, COMPLETED: 0, CANCELED: 0 }
    for (const r of rows) c[r.state]++
    return c
  }, [rows])

  const columns: ColumnDef<ProcessInstance>[] = [
    {
      id: "bpmnProcessId",
      header: "Process",
      cell: ({ row }) => (
        <div>
          <p className="text-[12px] font-semibold text-slate-700">{row.original.bpmnProcessId}</p>
          <p className="font-mono text-[10px] text-slate-400">v{row.original.processVersion}</p>
        </div>
      ),
    },
    {
      id: "key",
      header: "Instance Key",
      cell: ({ row }) => (
        <span className="font-mono text-[12px] text-blue-600">{row.original.key}</span>
      ),
    },
    {
      id: "state",
      header: "State",
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5">
          <StatusBadge status={row.original.state} />
          {row.original.incident && (
            <AlertCircle className="h-3.5 w-3.5 text-red-500" />
          )}
        </div>
      ),
    },
    {
      id: "startDate",
      header: "Started",
      cell: ({ row }) => <span className="text-[12px] text-slate-600">{fmt(row.original.startDate)}</span>,
    },
    {
      id: "endDate",
      header: "Ended",
      cell: ({ row }) => <span className="text-[12px] text-slate-600">{fmt(row.original.endDate)}</span>,
    },
    {
      id: "duration",
      header: "Duration",
      cell: ({ row }) => (
        <span className="text-[12px] text-slate-600">
          {duration(row.original.startDate, row.original.endDate)}
        </span>
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-[11px] text-slate-500 hover:text-blue-600"
          onClick={(e) => { e.stopPropagation(); setSelected(row.original) }}
        >
          View
        </Button>
      ),
    },
  ]

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="border-b border-slate-200 bg-white px-6 py-4">
        <h1 className="text-[18px] font-semibold text-slate-800">Workflow Monitor</h1>
        <p className="mt-0.5 text-[12px] text-slate-400">
          Live view of Zeebe process instances orchestrated by Payment Hub EE.
        </p>
      </div>

      <div className="flex items-center gap-4 border-b border-slate-100 bg-slate-50 px-6 py-3">
        <Metric label="Active"    value={counts.ACTIVE}    tone="blue" />
        <Metric label="Completed" value={counts.COMPLETED} tone="emerald" />
        <Metric label="Canceled"  value={counts.CANCELED}  tone="slate" />
        <Metric label="Open Incidents" value={incidents.data?.total ?? 0} tone="red" />
      </div>

      <div className="flex items-center gap-3 border-b border-slate-200 bg-white px-6 py-3">
        <Select value={stateFilter} onValueChange={(v) => setStateFilter(v as typeof stateFilter)}>
          <SelectTrigger className="h-8 w-[150px] text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATE_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value} className="text-xs">
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="relative flex-1 max-w-[320px]">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by process ID or instance key..."
            className="h-8 pl-8 text-xs border-slate-300"
          />
        </div>

        <div className="flex items-center gap-2 ml-auto text-[11px] text-slate-400">
          <span className={query.isFetching ? "text-blue-500" : ""}>
            {query.isFetching ? "Refreshing…" : "Auto-refresh 5s"}
          </span>
          <Button variant="ghost" size="sm" className="h-8 px-2 text-slate-400 hover:text-slate-600" onClick={() => query.refetch()}>
            <RefreshCw className={`h-3.5 w-3.5 ${query.isFetching ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        {query.isError ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <AlertCircle className="h-5 w-5 text-red-500 mb-2" />
            <p className="text-sm font-semibold text-slate-700">Could not reach Camunda Operate</p>
            <p className="mt-1 max-w-md text-[11px] text-slate-500">
              {(query.error as Error)?.message}
            </p>
            <p className="mt-3 text-[11px] text-slate-400">
              Verify <span className="font-mono">VITE_OPERATE_URL</span> in your .env and that the host is reachable.
              Self-signed cert? Accept it once at the URL in a browser tab.
            </p>
          </div>
        ) : (
          <DataTable<ProcessInstance>
            data={filtered}
            columns={columns}
            loading={query.isLoading}
            onRowClick={setSelected}
            emptyMessage="No process instances match this filter."
            virtualize={filtered.length > 50}
          />
        )}
      </div>

      <div className="flex items-center justify-between border-t border-slate-100 px-6 py-2">
        <p className="text-[11px] text-slate-400">
          Showing {filtered.length} of {query.data?.total ?? 0} instances
        </p>
      </div>

      {selected && <WorkflowDetailModal instance={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}

function Metric({ label, value, tone }: { label: string; value: number; tone: "blue" | "emerald" | "slate" | "red" }) {
  const toneClass = {
    blue:    "text-blue-600 bg-blue-50 border-blue-100",
    emerald: "text-emerald-600 bg-emerald-50 border-emerald-100",
    slate:   "text-slate-600 bg-slate-100 border-slate-200",
    red:     "text-red-600 bg-red-50 border-red-100",
  }[tone]
  return (
    <div className={`flex items-baseline gap-2 rounded-md border px-3 py-1.5 ${toneClass}`}>
      <span className="text-[18px] font-semibold tabular-nums">{value}</span>
      <span className="text-[10px] font-semibold uppercase tracking-wider opacity-80">{label}</span>
    </div>
  )
}
