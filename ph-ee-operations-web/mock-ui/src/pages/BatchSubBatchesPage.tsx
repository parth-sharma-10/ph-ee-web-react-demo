import { useNavigate, useParams, Link } from "react-router-dom"
import { useMemo } from "react"
import { ArrowLeft, RefreshCw, AlertCircle, Layers } from "lucide-react"
import { type ColumnDef } from "@tanstack/react-table"
import { useBatchDetail } from "@/features/payment-hub/hooks/useBatches"
import { DataTable } from "@/shared/ui/DataTable"
import { StatusBadge } from "@/components/StatusBadge"
import { Button } from "@/components/ui/button"
import type { SubBatchList } from "@/entities/types"

function fmtCurrency(n: number | null | undefined): string {
  if (n == null) return "—"
  return n.toLocaleString()
}

export function BatchSubBatchesPage() {
  const { batchId = "" } = useParams<{ batchId: string }>()
  const navigate = useNavigate()
  const query = useBatchDetail(batchId)

  const detail = query.data
  const subBatches: SubBatchList[] = useMemo(
    () => detail?.subBatchList ?? [],
    [detail]
  )

  const columns: ColumnDef<SubBatchList>[] = [
    {
      id: "subBatchId",
      header: "Sub-batch ID",
      cell: ({ row }) => (
        <span className="font-mono text-[12px] font-semibold text-blue-600">
          {row.original.subBatchId}
        </span>
      ),
    },
    {
      id: "payerFsp",
      header: "Payer FSP",
      cell: ({ row }) => <span className="text-[12px] text-slate-700">{row.original.payerFsp ?? "—"}</span>,
    },
    {
      id: "payeeFspSet",
      header: "Payee FSPs",
      cell: ({ row }) => {
        const set = row.original.payeeFspSet ?? []
        return (
          <div className="flex flex-wrap gap-1">
            {set.length === 0 && <span className="text-[11px] text-slate-400">—</span>}
            {set.slice(0, 3).map((p) => (
              <span key={p} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">{p}</span>
            ))}
            {set.length > 3 && <span className="text-[10px] text-slate-400">+{set.length - 3}</span>}
          </div>
        )
      },
    },
    {
      id: "total",
      header: "Instructions",
      cell: ({ row }) => (
        <span className="text-[12px] text-slate-700 tabular-nums">
          {row.original.totalInstructionCount ?? row.original.total ?? "—"}
        </span>
      ),
    },
    {
      id: "totalAmount",
      header: "Total Amount",
      cell: ({ row }) => (
        <span className="text-[12px] font-semibold text-slate-800 tabular-nums">
          {fmtCurrency(row.original.totalAmount)}
        </span>
      ),
    },
    {
      id: "approvedAmount",
      header: "Approved",
      cell: ({ row }) => (
        <span className="text-[12px] text-emerald-700 tabular-nums">
          {fmtCurrency(row.original.approvedAmount)}
          {row.original.approvedTransactionCount != null && (
            <span className="ml-1 text-slate-400">({row.original.approvedTransactionCount})</span>
          )}
        </span>
      ),
    },
    {
      id: "status",
      header: "Status",
      cell: ({ row }) =>
        row.original.status ? <StatusBadge status={row.original.status} /> : <span className="text-[11px] text-slate-400">—</span>,
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-[11px] text-slate-500 hover:text-blue-600"
          onClick={(e) => {
            e.stopPropagation()
            navigate(`/app/batches/${batchId}/sub/${row.original.subBatchId}`)
          }}
        >
          View transfers →
        </Button>
      ),
    },
  ]

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="border-b border-slate-200 bg-white px-6 py-4">
        <Link to="/app/batches" className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-700">
          <ArrowLeft className="h-3 w-3" />
          Back to Batches
        </Link>
        <div className="mt-2 flex items-center gap-3">
          <Layers className="h-4 w-4 text-blue-500" />
          <h1 className="text-[18px] font-semibold text-slate-800">Batch {batchId}</h1>
        </div>
        <p className="mt-0.5 text-[12px] text-slate-400">
          Sub-batches grouped by payer/payee FSP pair.
        </p>
      </div>

      {detail && (
        <div className="grid grid-cols-2 gap-3 border-b border-slate-100 bg-slate-50 px-6 py-3 md:grid-cols-4">
          <Stat label="Payer FSP"             value={detail.payerFsp ?? "—"} />
          <Stat label="Total instructions"    value={String(detail.totalInstruction ?? "—")} />
          <Stat label="Total batch amount"    value={fmtCurrency(detail.totalBatchAmount)} />
          <Stat label="Correlation ID"        value={detail.clientCorrelationId ?? "—"} mono />
        </div>
      )}

      <div className="flex items-center justify-end gap-2 border-b border-slate-200 bg-white px-6 py-2">
        <Button variant="ghost" size="sm" className="h-8 px-2 text-slate-400 hover:text-slate-600" onClick={() => query.refetch()}>
          <RefreshCw className={`h-3.5 w-3.5 ${query.isFetching ? "animate-spin" : ""}`} />
        </Button>
      </div>

      <div className="flex-1 overflow-auto">
        {query.isError ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <AlertCircle className="h-5 w-5 text-red-500 mb-2" />
            <p className="text-sm font-semibold text-slate-700">Could not load batch detail</p>
            <p className="mt-1 text-[11px] text-slate-400">{(query.error as Error)?.message}</p>
          </div>
        ) : (
          <DataTable<SubBatchList>
            data={subBatches}
            columns={columns}
            loading={query.isLoading}
            emptyMessage="No sub-batches yet — the batch may not have been routed."
            onRowClick={(row) => navigate(`/app/batches/${batchId}/sub/${row.subBatchId}`)}
          />
        )}
      </div>

      <div className="flex items-center justify-between border-t border-slate-100 px-6 py-2">
        <p className="text-[11px] text-slate-400">{subBatches.length} sub-batch{subBatches.length === 1 ? "" : "es"}</p>
      </div>
    </div>
  )
}

function Stat({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wider text-slate-400">{label}</p>
      <p className={`mt-0.5 text-[12px] font-medium text-slate-800 ${mono ? "font-mono break-all" : ""}`}>
        {value}
      </p>
    </div>
  )
}
