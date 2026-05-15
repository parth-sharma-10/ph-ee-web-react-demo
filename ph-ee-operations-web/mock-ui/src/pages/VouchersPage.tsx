import { useState } from "react"
import { Search, RefreshCw, AlertCircle, Ticket, Upload, ArrowRight } from "lucide-react"
import { type ColumnDef } from "@tanstack/react-table"
import { useVouchers } from "@/features/vouchers/hooks/useVouchers"
import { useHasAnyRole } from "@/features/auth/RoleGate"
import { MAKER_ROLES } from "@/features/auth/roles"
import { CreateVouchersPanel } from "@/features/vouchers/components/CreateVouchersPanel"
import { DataTable } from "@/shared/ui/DataTable"
import { StatusBadge } from "@/components/StatusBadge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useAuthStore } from "@/shared/lib/auth/store"
import type { Voucher } from "@/entities/types"
import { cn } from "@/lib/utils"

const TABS = [
  { value: "overview", label: "Overview" },
  { value: "list",     label: "Voucher Management" },
  { value: "create",   label: "Create Vouchers" },
]

const PAGE_SIZE = 25

function fmtDate(s: string) {
  if (!s) return "—"
  const d = new Date(s)
  if (isNaN(d.getTime())) return s
  return d.toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" })
}

export function VouchersPage() {
  const [activeTab, setActiveTab] = useState("overview")
  const [page, setPage]           = useState(0)
  const [search, setSearch]       = useState("")

  const canCreate = useHasAnyRole(MAKER_ROLES)
  const tenant = useAuthStore((s) => s.tenant)
  const query = useVouchers({ page, size: PAGE_SIZE })

  const rows = query.data?.content ?? []
  const filtered = rows.filter((v) => {
    if (search && !v.serialNumber?.toLowerCase().includes(search.toLowerCase()) &&
        !v.registeringInstitutionId?.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const columns: ColumnDef<Voucher>[] = [
    {
      id: "serialNumber",
      header: "Serial Number",
      cell: ({ row }) => (
        <span className="font-mono text-[12px] font-semibold text-blue-600">
          {row.original.serialNumber}
        </span>
      ),
    },
    {
      id: "createdDate",
      header: "Date Issued",
      cell: ({ row }) => (
        <span className="text-[12px] text-slate-600">{fmtDate(row.original.createdDate)}</span>
      ),
    },
    {
      id: "registeringInstitutionId",
      header: "Government Entity",
      cell: ({ row }) => (
        <span className="text-[12px] text-slate-700">{row.original.registeringInstitutionId}</span>
      ),
    },
    {
      id: "status",
      header: "Status",
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
  ]

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
        <h1 className="text-[18px] font-semibold text-slate-800">Voucher Management</h1>
      </div>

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
        {activeTab === "overview" && (
          <div className="flex-1 overflow-auto bg-slate-50 px-6 py-8">
            <div className="mx-auto grid max-w-4xl gap-5 md:grid-cols-2">
              <button
                onClick={() => setActiveTab("list")}
                className="group flex flex-col items-start rounded-lg border border-slate-200 bg-white p-6 text-left shadow-sm transition-all hover:border-blue-300 hover:shadow-md"
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-md bg-blue-50">
                  <Ticket className="h-5 w-5 text-blue-600" />
                </div>
                <h3 className="text-[14px] font-semibold text-slate-800">Retrieve Vouchers</h3>
                <p className="mt-1 text-[12px] leading-relaxed text-slate-500">
                  A voucher is a single-use payment instruction issued by a programme. Browse
                  every voucher in this tenant, filter by serial number or government entity, and
                  inspect status (active, redeemed, expired).
                </p>
                <span className="mt-4 inline-flex items-center gap-1 text-[12px] font-medium text-blue-600 group-hover:underline">
                  Browse vouchers <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </button>

              {canCreate && (
                <button
                  onClick={() => setActiveTab("create")}
                  className="group flex flex-col items-start rounded-lg border border-slate-200 bg-white p-6 text-left shadow-sm transition-all hover:border-emerald-300 hover:shadow-md"
                >
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-md bg-emerald-50">
                    <Upload className="h-5 w-5 text-emerald-600" />
                  </div>
                  <h3 className="text-[14px] font-semibold text-slate-800">Create Vouchers</h3>
                  <p className="mt-1 text-[12px] leading-relaxed text-slate-500">
                    Upload a CSV with the required columns:
                    <span className="ml-1 font-mono text-slate-700">instructionID, groupCode, currency, amount, payeeFunctionalID</span>.
                    Each row is validated against the Zod schema before being sent to the bulk
                    voucher endpoint.
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1 text-[12px] font-medium text-emerald-600 group-hover:underline">
                    Upload CSV <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </button>
              )}
            </div>
          </div>
        )}

        {activeTab === "list" && (
          <>
            <div className="flex items-center gap-3 border-b border-slate-200 bg-white px-6 py-3">
              <div className="relative flex-1 max-w-[320px]">
                <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by serial number or entity..."
                  className="h-8 pl-8 text-xs border-slate-300"
                />
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 px-2 text-slate-400 hover:text-slate-600"
                onClick={() => query.refetch()}
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </Button>
            </div>

            <div className="flex-1 overflow-auto">
              {query.isError ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <AlertCircle className="h-5 w-5 text-red-500 mb-2" />
                  <p className="text-sm font-semibold text-slate-700">Failed to load vouchers</p>
                  <p className="mt-1 text-[11px] text-slate-400">{(query.error as Error)?.message}</p>
                  <p className="mt-2 text-[11px] text-slate-400">Tenant: <span className="font-mono">{tenant}</span></p>
                </div>
              ) : (
                <DataTable<Voucher>
                  data={filtered}
                  columns={columns}
                  loading={query.isLoading}
                  virtualize={filtered.length > 50}
                  rowTitle={() => "Click for more info"}
                />
              )}
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 px-6 py-2">
              <p className="text-[11px] text-slate-400">
                Page {page + 1} · {rows.length} of {query.data?.totalElements ?? 0} vouchers
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs"
                  disabled={page === 0}
                  onClick={() => setPage(Math.max(0, page - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs"
                  disabled={query.data?.last ?? true}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        )}

        {activeTab === "create" && (
          canCreate
            ? <CreateVouchersPanel />
            : (
              <div className="flex flex-1 flex-col items-center justify-center text-center p-8">
                <AlertCircle className="h-5 w-5 text-slate-400 mb-2" />
                <p className="text-sm font-semibold text-slate-700">Access Restricted</p>
                <p className="mt-1 text-[12px] text-slate-500">You need Admin Maker role to create vouchers.</p>
              </div>
            )
        )}
      </div>
    </div>
  )
}
