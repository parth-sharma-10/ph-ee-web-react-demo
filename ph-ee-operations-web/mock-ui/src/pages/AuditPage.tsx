import { useState } from "react"
import { Search, RefreshCw, AlertCircle } from "lucide-react"
import { type ColumnDef } from "@tanstack/react-table"
import { useQuery } from "@tanstack/react-query"
import { getAuditTrails } from "@/features/system/api/system.api"
import { DataTable } from "@/shared/ui/DataTable"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useAuthStore } from "@/shared/lib/auth/store"
import type { AuditTrail } from "@/entities/types"

const PAGE_SIZE = 25

function fmtDate(s: string | null) {
  if (!s) return "—"
  const d = new Date(s)
  return isNaN(d.getTime()) ? s : d.toLocaleString("en-US")
}

export function AuditPage() {
  const [page, setPage]     = useState(0)
  const [search, setSearch] = useState("")
  const tenant = useAuthStore((s) => s.tenant)

  const query = useQuery({
    queryKey: ["audits", tenant, page],
    queryFn: () =>
      getAuditTrails({
        offset: page * PAGE_SIZE,
        limit: PAGE_SIZE,
        sortOrder: "DESC",
        orderBy: "id",
      }),
  })

  const rows = query.data?.pageItems ?? []
  const filtered = rows.filter((r) => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      r.actionName?.toLowerCase().includes(q) ||
      r.entityName?.toLowerCase().includes(q) ||
      r.maker?.toLowerCase().includes(q)
    )
  })

  const columns: ColumnDef<AuditTrail>[] = [
    {
      id: "id",
      header: "ID",
      cell: ({ row }) => <span className="font-mono text-[12px] text-slate-500">{row.original.id}</span>,
    },
    {
      id: "actionName",
      header: "Action",
      cell: ({ row }) => (
        <span className="rounded bg-blue-50 text-blue-700 px-2 py-0.5 text-[11px] font-medium">
          {row.original.actionName}
        </span>
      ),
    },
    {
      id: "entityName",
      header: "Entity",
      cell: ({ row }) => <span className="text-[12px] text-slate-700">{row.original.entityName}</span>,
    },
    {
      id: "resourceId",
      header: "Resource",
      cell: ({ row }) => <span className="font-mono text-[12px] text-slate-600">{row.original.resourceId}</span>,
    },
    {
      id: "maker",
      header: "Maker",
      cell: ({ row }) => (
        <div className="text-[12px]">
          <p className="text-slate-700">{row.original.maker}</p>
          <p className="text-[10px] text-slate-400">{fmtDate(row.original.madeOnDate)}</p>
        </div>
      ),
    },
    {
      id: "checker",
      header: "Checker",
      cell: ({ row }) =>
        row.original.checker ? (
          <div className="text-[12px]">
            <p className="text-slate-700">{row.original.checker}</p>
            <p className="text-[10px] text-slate-400">{fmtDate(row.original.checkedOnDate)}</p>
          </div>
        ) : (
          <span className="text-[12px] text-slate-300">—</span>
        ),
    },
    {
      id: "result",
      header: "Result",
      cell: ({ row }) => {
        const r = row.original.processingResult
        const ok = r === "PROCESSED" || r === "SUCCESS"
        return (
          <span className={
            ok
              ? "rounded bg-emerald-50 text-emerald-700 px-2 py-0.5 text-[11px] font-medium"
              : "rounded bg-amber-50 text-amber-700 px-2 py-0.5 text-[11px] font-medium"
          }>
            {r}
          </span>
        )
      },
    },
  ]

  const total = query.data?.totalFilteredRecords ?? 0

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
        <div>
          <h1 className="text-[18px] font-semibold text-slate-800">Audit Trails</h1>
          <p className="mt-0.5 text-[12px] text-slate-400">All system actions, approvals, and configuration changes</p>
        </div>
      </div>

      <div className="flex items-center gap-3 border-b border-slate-200 bg-white px-6 py-3">
        <div className="relative flex-1 max-w-[320px]">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by action, entity, maker..."
            className="h-8 pl-8 text-xs border-slate-300"
          />
        </div>
        <Button variant="ghost" size="sm" className="h-8 px-2 text-slate-400 hover:text-slate-600" onClick={() => query.refetch()}>
          <RefreshCw className="h-3.5 w-3.5" />
        </Button>
      </div>

      <div className="flex-1 overflow-auto">
        {query.isError ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <AlertCircle className="h-5 w-5 text-red-500 mb-2" />
            <p className="text-sm font-semibold text-slate-700">Failed to load audit trails</p>
            <p className="mt-1 text-[11px] text-slate-400">{(query.error as Error)?.message}</p>
          </div>
        ) : (
          <DataTable<AuditTrail>
            data={filtered}
            columns={columns}
            loading={query.isLoading}
            virtualize={filtered.length > 50}
          />
        )}
      </div>

      <div className="flex items-center justify-between border-t border-slate-100 px-6 py-2">
        <p className="text-[11px] text-slate-400">
          Page {page + 1} · {rows.length} of {total} records
        </p>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="h-7 text-xs" disabled={page === 0} onClick={() => setPage(Math.max(0, page - 1))}>
            Previous
          </Button>
          <Button variant="outline" size="sm" className="h-7 text-xs" disabled={(page + 1) * PAGE_SIZE >= total} onClick={() => setPage(page + 1)}>
            Next
          </Button>
        </div>
      </div>
    </div>
  )
}
