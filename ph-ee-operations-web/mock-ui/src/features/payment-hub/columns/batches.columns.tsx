import { type ColumnDef } from "@tanstack/react-table"
import { Eye } from "lucide-react"
import type { BatchData } from "@/entities/types"
import { StatusBadge } from "@/components/StatusBadge"
import { Button } from "@/components/ui/button"

function fmtDate(v: string | null) {
  if (!v) return "—"
  const d = new Date(v)
  if (isNaN(d.getTime())) return v
  return d.toLocaleString("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
}

function fmt(n: number | string | null | undefined) {
  if (n == null) return "—"
  return Number(n).toLocaleString()
}

function deriveStatus(b: BatchData): string {
  if (b.failed > 0 && b.completed === 0 && b.ongoing === 0) return "FAILED"
  if (b.completed === b.totalTransactions && b.totalTransactions > 0) return "COMPLETED"
  if (b.failed > 0 && b.completed > 0) return "PARTIAL"
  if (b.ongoing > 0) return "PROCESSING"
  return "PENDING"
}

// ─── Columns shared by both views ──────────────────────────────────────────
const baseColumns = (
  onView: (batch: BatchData) => void
): ColumnDef<BatchData>[] => [
  {
    id: "batchId",
    header: "Batch Reference Number",
    cell: ({ row }) => (
      <div>
        <span className="font-mono text-[12px] font-semibold text-blue-600">
          {row.original.batchId}
        </span>
        <p className="mt-0.5 text-[10px] text-slate-400 max-w-[200px] truncate" title={row.original.requestFile}>
          {row.original.requestFile}
        </p>
      </div>
    ),
  },
  {
    id: "startedAt",
    header: "Start Time",
    cell: ({ row }) => <span className="text-[12px] text-slate-600">{fmtDate(row.original.startedAt)}</span>,
  },
  {
    id: "completedAt",
    header: "Completed Time",
    cell: ({ row }) => <span className="text-[12px] text-slate-600">{fmtDate(row.original.completedAt)}</span>,
  },
  {
    id: "totalAmount",
    header: "Amount",
    cell: ({ row }) => (
      <span className="text-[12px] font-semibold text-slate-800">
        {fmt(row.original.totalAmount)}
      </span>
    ),
  },
  {
    id: "transactions",
    header: "Transactions",
    cell: ({ row }) => (
      <div className="text-[12px]">
        <span className="font-semibold text-emerald-600">{fmt(row.original.completed)}</span>
        <span className="text-slate-400"> / {fmt(row.original.totalTransactions)}</span>
        {row.original.failed > 0 && (
          <p className="text-[10px] text-red-500">{fmt(row.original.failed)} failed</p>
        )}
      </div>
    ),
  },
  {
    id: "status",
    header: "Status",
    cell: ({ row }) => <StatusBadge status={deriveStatus(row.original)} />,
  },
  {
    id: "actions",
    header: "",
    cell: ({ row }) => (
      <Button
        variant="ghost"
        size="sm"
        className="h-7 gap-1 px-2 text-[11px] text-slate-500 hover:text-blue-600"
        onClick={(e) => { e.stopPropagation(); onView(row.original) }}
      >
        <Eye className="h-3 w-3" />
        View
      </Button>
    ),
  },
]

// ─── GovStack: shows registeringInstitutionId (Source Ministry) ───────────
export function govBatchColumns(onView: (b: BatchData) => void): ColumnDef<BatchData>[] {
  const cols = baseColumns(onView)
  cols.splice(3, 0, {
    id: "registeringInstitutionId",
    header: "Source Ministry",
    cell: ({ row }) => (
      <span className="text-[12px] text-slate-700">
        {row.original.registeringInstitutionId?.replace(/_/g, " ") ?? "—"}
      </span>
    ),
  })
  return cols
}

// ─── DFSP: shows payerFsp ────────────────────────────────────────────────
export function dfspBatchColumns(onView: (b: BatchData) => void): ColumnDef<BatchData>[] {
  const cols = baseColumns(onView)
  cols.splice(3, 0, {
    id: "payerFsp",
    header: "Payer FSP",
    cell: ({ row }) => (
      <span className="text-[12px] text-slate-700">{row.original.payerFsp ?? "—"}</span>
    ),
  })
  return cols
}
