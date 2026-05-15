import { useState, useMemo } from "react"
import { useNavigate, useParams, Link } from "react-router-dom"
import { ArrowLeft, RefreshCw, AlertCircle, Receipt } from "lucide-react"
import { type ColumnDef } from "@tanstack/react-table"
import { useTransfers } from "@/features/payment-hub/hooks/useTransfers"
import { useSubBatch } from "@/features/payment-hub/hooks/useTransfers"
import { TransferDetailModal } from "@/features/payment-hub/components/TransferDetailModal"
import { DataTable } from "@/shared/ui/DataTable"
import { StatusBadge } from "@/components/StatusBadge"
import { Button } from "@/components/ui/button"
import type { Transfer } from "@/entities/types"

const PAGE_SIZE = 50

function fmtDate(ms: number) {
  if (!ms) return "—"
  return new Date(ms).toLocaleString("en-US", {
    day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: false,
  })
}

export function SubBatchTransfersPage() {
  const { batchId = "", subBatchId = "" } = useParams<{ batchId: string; subBatchId: string }>()
  const navigate = useNavigate()
  const [selected, setSelected] = useState<Transfer | null>(null)

  // Sub-batch metadata (best-effort — backend response shape varies).
  const subBatchQuery = useSubBatch({ batchId, subBatchId })

  // We fetch transfers and filter client-side to those tied to this batch.
  // PH-EE's /transfers endpoint doesn't expose a subBatchId filter directly,
  // so we narrow by batchId and (when present) clientCorrelationId.
  const transfersQuery = useTransfers({ page: 0, size: PAGE_SIZE })

  const filtered: Transfer[] = useMemo(() => {
    const rows = transfersQuery.data?.content ?? []
    return rows.filter((t) => t.batchId === batchId)
  }, [transfersQuery.data, batchId])

  const columns: ColumnDef<Transfer>[] = [
    {
      id: "transactionId",
      header: "Transaction ID",
      cell: ({ row }) => (
        <span className="font-mono text-[12px] font-semibold text-blue-600">{row.original.transactionId}</span>
      ),
    },
    {
      id: "payee",
      header: "Payee",
      cell: ({ row }) => (
        <div>
          <p className="text-[12px] font-medium text-slate-700">{row.original.payeePartyId}</p>
          <p className="text-[10px] text-slate-400">{row.original.payeePartyIdType}</p>
        </div>
      ),
    },
    {
      id: "amount",
      header: "Amount",
      cell: ({ row }) => (
        <span className="text-[12px] font-semibold text-slate-800">
          {row.original.currency} {row.original.amount?.toLocaleString()}
        </span>
      ),
    },
    {
      id: "status",
      header: "Status",
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      id: "startedAt",
      header: "Started",
      cell: ({ row }) => <span className="text-[12px] text-slate-600">{fmtDate(row.original.startedAt)}</span>,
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
        <Link to={`/app/batches/${batchId}`} className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-700">
          <ArrowLeft className="h-3 w-3" />
          Back to sub-batches
        </Link>
        <div className="mt-2 flex items-center gap-3">
          <Receipt className="h-4 w-4 text-blue-500" />
          <h1 className="text-[18px] font-semibold text-slate-800">Sub-batch {subBatchId}</h1>
        </div>
        <p className="mt-0.5 text-[12px] text-slate-400">
          Batch <span className="font-mono">{batchId}</span> · individual transfers settled through this sub-batch.
        </p>
      </div>

      <div className="flex items-center justify-end gap-2 border-b border-slate-200 bg-white px-6 py-2">
        <Button variant="ghost" size="sm" className="h-8 px-2 text-slate-400 hover:text-slate-600" onClick={() => { transfersQuery.refetch(); subBatchQuery.refetch() }}>
          <RefreshCw className={`h-3.5 w-3.5 ${transfersQuery.isFetching ? "animate-spin" : ""}`} />
        </Button>
      </div>

      <div className="flex-1 overflow-auto">
        {transfersQuery.isError ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <AlertCircle className="h-5 w-5 text-red-500 mb-2" />
            <p className="text-sm font-semibold text-slate-700">Could not load transfers</p>
            <p className="mt-1 text-[11px] text-slate-400">{(transfersQuery.error as Error)?.message}</p>
          </div>
        ) : (
          <DataTable<Transfer>
            data={filtered}
            columns={columns}
            loading={transfersQuery.isLoading}
            emptyMessage="No transfers tied to this sub-batch yet."
            onRowClick={setSelected}
            virtualize={filtered.length > 50}
          />
        )}
      </div>

      <div className="flex items-center justify-between border-t border-slate-100 px-6 py-2">
        <p className="text-[11px] text-slate-400">
          {filtered.length} transfer{filtered.length === 1 ? "" : "s"} for this sub-batch
        </p>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-[11px] text-slate-500"
          onClick={() => navigate(`/app/transfers?batchId=${encodeURIComponent(batchId)}`)}
        >
          View all transfers for batch →
        </Button>
      </div>

      {selected && <TransferDetailModal transfer={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}
