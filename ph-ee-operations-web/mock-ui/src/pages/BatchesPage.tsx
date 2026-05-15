import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { Search, RefreshCw, AlertCircle } from "lucide-react"
import { env } from "@/shared/lib/env"
import { useBatches } from "@/features/payment-hub/hooks/useBatches"
import { useTransfers } from "@/features/payment-hub/hooks/useTransfers"
import { useHasAnyRole } from "@/features/auth/RoleGate"
import { ADMIN_ROLES, DFSP_ROLES, MAKER_ROLES } from "@/features/auth/roles"
import {
  govBatchColumns,
  dfspBatchColumns,
} from "@/features/payment-hub/columns/batches.columns"
import { BatchDetailModal } from "@/features/payment-hub/components/BatchDetailModal"
import { CreateBatchPanel } from "@/features/payment-hub/components/CreateBatchPanel"
import { TransferDetailModal } from "@/features/payment-hub/components/TransferDetailModal"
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
import { useAuthStore } from "@/shared/lib/auth/store"
import { type ColumnDef } from "@tanstack/react-table"
import type { BatchData, Transfer } from "@/entities/types"
import { cn } from "@/lib/utils"

const TABS = [
  { value: "batches",   label: "Main Batches" },
  { value: "create",    label: "Create Batch" },
  { value: "transfers", label: "Transfers" },
]

const PAGE_SIZE = 25

function fmtTransferDate(ms: number) {
  if (!ms) return "—"
  return new Date(ms).toLocaleString("en-US", {
    day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: false,
  })
}

export function BatchesPage() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab]               = useState("batches")
  const [page, setPage]                         = useState(0)
  const [search, setSearch]                     = useState("")
  const [statusFilter, setStatusFilter]         = useState("ALL")
  const [selectedBatch, setSelectedBatch]       = useState<BatchData | null>(null)
  const [selectedTransfer, setSelectedTransfer] = useState<Transfer | null>(null)
  const tenant = useAuthStore((s) => s.tenant)

  // Role-based view (per proposal: GovStack vs DFSP get different columns)
  const isAdmin   = useHasAnyRole(ADMIN_ROLES)
  const isDfsp    = useHasAnyRole(DFSP_ROLES)
  const canCreate = useHasAnyRole(MAKER_ROLES)

  // Role-based default filter for the batches list:
  //   admin → no filter (operator view)
  //   dfsp  → only rows matching the current tenant as payerFsp
  //   gov   → only rows matching VITE_REGISTERING_INSTITUTION_ID
  const defaultFilter: { kind: "dfsp" | "gov"; value: string } | null = isAdmin
    ? null
    : isDfsp
      ? { kind: "dfsp", value: tenant }
      : { kind: "gov",  value: env.backend.registeringInstitutionId }

  const goToBatch = (b: BatchData) => navigate(`/app/batches/${b.batchId}`)

  const batchesQuery = useBatches({ page, size: PAGE_SIZE, sortOrder: "DESC", orderBy: "id" })
  const transfersQuery = useTransfers({ page, size: PAGE_SIZE })

  const columns = isDfsp
    ? dfspBatchColumns(setSelectedBatch)
    : govBatchColumns(setSelectedBatch)

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
        <div>
          <h1 className="text-[18px] font-semibold text-slate-800">Batch Payments</h1>
          <p className="mt-0.5 text-[12px] text-slate-400">
            {isDfsp ? "DFSP view — filtered by payerFsp" : "GovStack view — filtered by registering institution"}
          </p>
        </div>
      </div>

      {/* Tab bar */}
      <div className="flex border-b border-slate-200 bg-white px-6">
        {TABS.map((t) => (
          <button
            key={t.value}
            onClick={() => setActiveTab(t.value)}
            className={cn(
              "border-b-2 px-4 py-3 text-[13px] font-medium transition-colors",
              activeTab === t.value
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-slate-500 hover:text-slate-700"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex flex-1 flex-col overflow-hidden">
        {activeTab === "batches" && (
          <BatchesTab
            page={page}
            setPage={setPage}
            search={search}
            setSearch={setSearch}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            columns={columns}
            query={batchesQuery}
            onRowClick={goToBatch}
            defaultFilter={defaultFilter}
          />
        )}

        {activeTab === "create" && (
          canCreate ? <CreateBatchPanel /> : <NoAccess message="You need Admin Maker role to create batches." />
        )}

        {activeTab === "transfers" && (
          <TransfersTab
            page={page}
            setPage={setPage}
            search={search}
            setSearch={setSearch}
            query={transfersQuery}
            onView={setSelectedTransfer}
          />
        )}
      </div>

      {selectedBatch && (
        <BatchDetailModal
          batch={selectedBatch}
          onClose={() => setSelectedBatch(null)}
          onViewSubBatches={(b) => { setSelectedBatch(null); navigate(`/app/batches/${b.batchId}`) }}
        />
      )}
      {selectedTransfer && (
        <TransferDetailModal transfer={selectedTransfer} onClose={() => setSelectedTransfer(null)} />
      )}
    </div>
  )
}

interface BatchesTabProps {
  page: number
  setPage: (p: number) => void
  search: string
  setSearch: (s: string) => void
  statusFilter: string
  setStatusFilter: (s: string) => void
  columns: ColumnDef<BatchData>[]
  query: ReturnType<typeof useBatches>
  onRowClick: (b: BatchData) => void
  defaultFilter: { kind: "dfsp" | "gov"; value: string } | null
}

function BatchesTab({
  page, setPage, search, setSearch, statusFilter, setStatusFilter, columns, query, onRowClick, defaultFilter,
}: BatchesTabProps) {
  const tenant = useAuthStore((s) => s.tenant)
  const allRows = query.data?.data ?? []
  const filtered = allRows.filter((b) => {
    // Role default filter — gov sees their registeringInstitutionId, dfsp sees their payerFsp
    if (defaultFilter?.kind === "dfsp" && b.payerFsp !== defaultFilter.value) return false
    if (defaultFilter?.kind === "gov"  && b.registeringInstitutionId !== defaultFilter.value) return false
    if (search && !b.batchId.toLowerCase().includes(search.toLowerCase()) &&
        !b.requestFile?.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })
  const totalBatches = query.data?.totalBatches ?? 0

  return (
    <>
      <FilterBar
        search={search}
        setSearch={setSearch}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        onRefresh={() => query.refetch()}
        placeholder="Search by batch ID or filename..."
      />

      <div className="flex-1 overflow-auto">
        {query.isError && (
          <ErrorState
            message="Failed to load batches"
            detail={(query.error as Error)?.message}
            tenant={tenant}
          />
        )}
        {!query.isError && (
          <DataTable<BatchData>
            data={filtered}
            columns={columns}
            loading={query.isLoading}
            onRowClick={onRowClick}
            emptyMessage={defaultFilter
              ? `No batches match your ${defaultFilter.kind === "dfsp" ? "DFSP" : "Gov"} filter (${defaultFilter.value}).`
              : "No batches yet."}
            virtualize={filtered.length > 50}
          />
        )}
      </div>

      <Pagination
        page={page}
        setPage={setPage}
        total={totalBatches}
        loaded={allRows.length}
        loading={query.isFetching}
      />
    </>
  )
}

interface TransfersTabProps {
  page: number
  setPage: (p: number) => void
  search: string
  setSearch: (s: string) => void
  query: ReturnType<typeof useTransfers>
  onView: (t: Transfer) => void
}

function TransfersTab({ page, setPage, search, setSearch, query, onView }: TransfersTabProps) {
  const tenant = useAuthStore((s) => s.tenant)
  const rows = query.data?.content ?? []
  const filtered = rows.filter((t) => {
    if (search && !t.transactionId?.toLowerCase().includes(search.toLowerCase())) return false
    return true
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
      cell: ({ row }) => (
        <span className="text-[12px] text-slate-600">{fmtTransferDate(row.original.startedAt)}</span>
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
          onClick={(e) => { e.stopPropagation(); onView(row.original) }}
        >
          View
        </Button>
      ),
    },
  ]

  return (
    <>
      <FilterBar
        search={search}
        setSearch={setSearch}
        onRefresh={() => query.refetch()}
        placeholder="Search by transaction ID..."
      />

      <div className="flex-1 overflow-auto">
        {query.isError && (
          <ErrorState
            message="Failed to load transfers"
            detail={(query.error as Error)?.message}
            tenant={tenant}
          />
        )}
        {!query.isError && (
          <DataTable<Transfer>
            data={filtered}
            columns={columns}
            loading={query.isLoading}
            onRowClick={onView}
            virtualize={filtered.length > 50}
          />
        )}
      </div>

      <Pagination
        page={page}
        setPage={setPage}
        total={query.data?.totalElements ?? 0}
        loaded={rows.length}
        loading={query.isFetching}
      />
    </>
  )
}

interface FilterBarProps {
  search: string
  setSearch: (s: string) => void
  statusFilter?: string
  setStatusFilter?: (s: string) => void
  onRefresh: () => void
  placeholder: string
}

function FilterBar({ search, setSearch, statusFilter, setStatusFilter, onRefresh, placeholder }: FilterBarProps) {
  return (
    <div className="flex items-center gap-3 border-b border-slate-200 bg-white px-6 py-3">
      <div className="relative flex-1 max-w-[320px]">
        <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={placeholder}
          className="h-8 pl-8 text-xs border-slate-300"
        />
      </div>
      {statusFilter !== undefined && setStatusFilter && (
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="h-8 w-40 text-xs border-slate-300">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL" className="text-xs">All Statuses</SelectItem>
            <SelectItem value="COMPLETED" className="text-xs">Completed</SelectItem>
            <SelectItem value="PROCESSING" className="text-xs">Processing</SelectItem>
            <SelectItem value="FAILED" className="text-xs">Failed</SelectItem>
            <SelectItem value="PARTIAL" className="text-xs">Partial</SelectItem>
            <SelectItem value="PENDING" className="text-xs">Pending</SelectItem>
          </SelectContent>
        </Select>
      )}
      <Button variant="ghost" size="sm" className="h-8 px-2 text-slate-400 hover:text-slate-600" onClick={onRefresh}>
        <RefreshCw className="h-3.5 w-3.5" />
      </Button>
    </div>
  )
}

interface PaginationProps {
  page: number
  setPage: (p: number) => void
  total: number
  loaded: number
  loading: boolean
}

function Pagination({ page, setPage, total, loaded, loading }: PaginationProps) {
  return (
    <div className="flex items-center justify-between border-t border-slate-100 px-6 py-2">
      <p className="text-[11px] text-slate-400">
        {loading ? "Loading…" : `Page ${page + 1} · ${loaded} of ${total} records`}
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          className="h-7 text-xs"
          disabled={page === 0 || loading}
          onClick={() => setPage(Math.max(0, page - 1))}
        >
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="h-7 text-xs"
          disabled={loaded < PAGE_SIZE || loading}
          onClick={() => setPage(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  )
}

function ErrorState({ message, detail, tenant }: { message: string; detail?: string; tenant: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-red-200 bg-red-50">
        <AlertCircle className="h-5 w-5 text-red-500" />
      </div>
      <p className="text-sm font-semibold text-slate-700">{message}</p>
      {detail && <p className="mt-1 max-w-md text-[11px] text-slate-400">{detail}</p>}
      <p className="mt-2 text-[11px] text-slate-400">Tenant: <span className="font-mono">{tenant}</span></p>
    </div>
  )
}

function NoAccess({ message }: { message: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center text-center p-8">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50">
        <AlertCircle className="h-5 w-5 text-slate-400" />
      </div>
      <p className="text-sm font-semibold text-slate-700">Access Restricted</p>
      <p className="mt-1 max-w-md text-[12px] text-slate-500">{message}</p>
    </div>
  )
}
