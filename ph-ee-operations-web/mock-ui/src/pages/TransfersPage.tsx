import { useState } from "react"
import { Search, RefreshCw, AlertCircle } from "lucide-react"
import { type ColumnDef } from "@tanstack/react-table"
import { useTransfers } from "@/features/payment-hub/hooks/useTransfers"
import { TransferDetailModal } from "@/features/payment-hub/components/TransferDetailModal"
import { DataTable } from "@/shared/ui/DataTable"
import { StatusBadge } from "@/components/StatusBadge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useAuthStore } from "@/shared/lib/auth/store"
import type { Transfer } from "@/entities/types"

const PAGE_SIZE = 25

function fmtDate(ms: number) {
  if (!ms) return "—"
  return new Date(ms).toLocaleString("en-US", {
    day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: false,
  })
}

export function TransfersPage() {
  const [page, setPage]                 = useState(0)
  const [search, setSearch]             = useState("")
  const [selected, setSelected]         = useState<Transfer | null>(null)
  const tenant = useAuthStore((s) => s.tenant)

  const query = useTransfers({ page, size: PAGE_SIZE })

  const rows = query.data?.content ?? []
  const filtered = rows.filter((t) => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      t.transactionId?.toLowerCase().includes(q) ||
      t.payeePartyId?.toLowerCase().includes(q) ||
      t.payerPartyId?.toLowerCase().includes(q)
    )
  })

  const columns: ColumnDef<Transfer>[] = [
    {
      id: "transactionId",
      header: "Transaction ID",
      cell: ({ row }) => (
        <span className="font-mono text-[12px] font-semibold text-blue-600">
          {row.original.transactionId}
        </span>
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
      id: "payerDfsp",
      header: "Payer DFSP",
      cell: ({ row }) => <span className="text-[12px]">{row.original.payerDfspId}</span>,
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
        <h1 className="text-[18px] font-semibold text-slate-800">Transfers</h1>
        <p className="mt-0.5 text-[12px] text-slate-400">Individual transfer records across all payment rails</p>
      </div>

      <div className="flex items-center gap-3 border-b border-slate-200 bg-white px-6 py-3">
        <div className="relative flex-1 max-w-[320px]">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by transaction ID, payee, payer..."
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
            <p className="text-sm font-semibold text-slate-700">Failed to load transfers</p>
            <p className="mt-1 text-[11px] text-slate-400">{(query.error as Error)?.message}</p>
            <p className="mt-2 text-[11px] text-slate-400">Tenant: <span className="font-mono">{tenant}</span></p>
          </div>
        ) : (
          <DataTable<Transfer>
            data={filtered}
            columns={columns}
            loading={query.isLoading}
            onRowClick={setSelected}
            virtualize={filtered.length > 50}
            rowTitle={() => "Click for more info"}
          />
        )}
      </div>

      <div className="flex items-center justify-between border-t border-slate-100 px-6 py-2">
        <p className="text-[11px] text-slate-400">
          Page {page + 1} · {rows.length} of {query.data?.totalElements ?? 0} transfers
        </p>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="h-7 text-xs" disabled={page === 0} onClick={() => setPage(Math.max(0, page - 1))}>
            Previous
          </Button>
          <Button variant="outline" size="sm" className="h-7 text-xs" disabled={query.data?.last ?? true} onClick={() => setPage(page + 1)}>
            Next
          </Button>
        </div>
      </div>

      {selected && <TransferDetailModal transfer={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}
