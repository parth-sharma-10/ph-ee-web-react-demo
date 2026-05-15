import { useState, useRef } from "react"
import { Search, RefreshCw, Plus, AlertCircle, Upload, FileText, CheckCircle2, X, Download } from "lucide-react"
import { parseCsvWithSchema, downloadCsvTemplate, type CsvRowError } from "@/shared/lib/csv"
import { type ColumnDef } from "@tanstack/react-table"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useAccounts, useCreateAccount } from "@/features/account-mapper/hooks/useAccounts"
import { useHasAnyRole } from "@/features/auth/RoleGate"
import { MAKER_ROLES } from "@/features/auth/roles"
import { DataTable } from "@/shared/ui/DataTable"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useAuthStore } from "@/shared/lib/auth/store"
import { env } from "@/shared/lib/env"
import type { Account } from "@/entities/types"
import { cn } from "@/lib/utils"

const PAGE_SIZE = 25

const MODALITIES = ["BANK_ACCOUNT", "MOBILE_MONEY", "VOUCHER", "WALLET"]

const createSchema = z.object({
  payeeIdentity: z.string().min(1, "Functional ID is required"),
  paymentModality: z.string().min(1, "Modality is required"),
  financialAddress: z.string().min(1, "Financial address is required"),
  bankingInstitutionCode: z.string().min(1, "Institution code is required"),
})

type CreateInput = z.infer<typeof createSchema>

const modalityColors: Record<string, string> = {
  BANK_ACCOUNT: "bg-blue-50 text-blue-700",
  MOBILE_MONEY: "bg-emerald-50 text-emerald-700",
  VOUCHER: "bg-violet-50 text-violet-700",
  WALLET: "bg-amber-50 text-amber-700",
}

type Tab = "list" | "import"

export function AccountMapperPage() {
  const [tab, setTab]       = useState<Tab>("list")
  const [page, setPage]     = useState(0)
  const [search, setSearch] = useState("")
  const [showCreate, setShowCreate] = useState(false)

  const canCreate = useHasAnyRole(MAKER_ROLES)
  const tenant = useAuthStore((s) => s.tenant)
  const query = useAccounts({ page, pageSize: PAGE_SIZE, sortOrder: "DESC", orderBy: "id" })

  const rows = query.data?.content ?? []
  const filtered = rows.filter((a) => {
    if (search) {
      const q = search.toLowerCase()
      return (
        a.payeeIdentity?.toLowerCase().includes(q) ||
        a.financialAddress?.toLowerCase().includes(q) ||
        a.bankingInstitutionCode?.toLowerCase().includes(q)
      )
    }
    return true
  })

  const columns: ColumnDef<Account>[] = [
    {
      id: "registeringInstitutionId",
      header: "Government Entity",
      cell: ({ row }) => <span className="text-[12px] text-slate-700">{row.original.registeringInstitutionId}</span>,
    },
    {
      id: "payeeIdentity",
      header: "Functional ID",
      cell: ({ row }) => (
        <span className="font-mono text-[12px] font-semibold text-blue-600">{row.original.payeeIdentity}</span>
      ),
    },
    {
      id: "bankingInstitutionCode",
      header: "Financial Institution",
      cell: ({ row }) => <span className="text-[12px] text-slate-700">{row.original.bankingInstitutionCode}</span>,
    },
    {
      id: "financialAddress",
      header: "Financial Address",
      cell: ({ row }) => <span className="font-mono text-[12px] text-slate-600">{row.original.financialAddress}</span>,
    },
    {
      id: "paymentModality",
      header: "Payment Modality",
      cell: ({ row }) => (
        <span className={cn("rounded px-2 py-0.5 text-[11px] font-medium", modalityColors[row.original.paymentModality] ?? "bg-slate-100 text-slate-600")}>
          {row.original.paymentModality?.replace(/_/g, " ")}
        </span>
      ),
    },
  ]

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
        <div>
          <h1 className="text-[18px] font-semibold text-slate-800">Account Management</h1>
          <p className="mt-0.5 text-[12px] text-slate-400">Beneficiary directory — Functional ID → Financial Address</p>
        </div>
        {canCreate && tab === "list" && (
          <Button
            size="sm"
            className="h-8 bg-blue-600 hover:bg-blue-700 text-white text-xs"
            onClick={() => setShowCreate(true)}
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Create Beneficiary
          </Button>
        )}
      </div>

      {/* Section tabs (proposal Weeks 10-11: Display + Add Beneficiary) */}
      <div className="flex border-b border-slate-200 bg-white px-6">
        <button
          onClick={() => setTab("list")}
          className={cn(
            "border-b-2 px-4 py-3 text-[13px] font-medium transition-colors",
            tab === "list"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-slate-500 hover:text-slate-700"
          )}
        >
          Beneficiaries
        </button>
        {canCreate && (
          <button
            onClick={() => setTab("import")}
            className={cn(
              "border-b-2 px-4 py-3 text-[13px] font-medium transition-colors",
              tab === "import"
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-slate-500 hover:text-slate-700"
            )}
          >
            Add Beneficiary (CSV)
          </button>
        )}
      </div>

      {tab === "list" && (
        <>
          <div className="flex items-center gap-3 border-b border-slate-200 bg-white px-6 py-3">
            <div className="relative flex-1 max-w-[320px]">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by ID, address, institution..."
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
                <p className="text-sm font-semibold text-slate-700">Failed to load beneficiaries</p>
                <p className="mt-1 text-[11px] text-slate-400">{(query.error as Error)?.message}</p>
                <p className="mt-2 text-[11px] text-slate-400">Tenant: <span className="font-mono">{tenant}</span></p>
              </div>
            ) : (
              <DataTable<Account>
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
              Page {page + 1} · {rows.length} of {query.data?.totalElements ?? 0} beneficiaries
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
        </>
      )}

      {tab === "import" && canCreate && <BeneficiaryImportPanel onDone={() => setTab("list")} />}

      {showCreate && <CreateAccountModal onClose={() => setShowCreate(false)} />}
    </div>
  )
}

// ─── Beneficiary CSV import (proposal Weeks 10-11: Add Beneficiary) ────────
const beneficiaryCsvSchema = z.object({
  payeeIdentity: z.string().min(1),
  paymentModality: z.enum(["BANK_ACCOUNT", "MOBILE_MONEY", "VOUCHER", "WALLET"]),
  financialAddress: z.string().min(1),
  bankingInstitutionCode: z.string().min(1),
})

type BeneficiaryCsvRow = z.infer<typeof beneficiaryCsvSchema>

interface BeneficiaryImportPanelProps {
  onDone: () => void
}

function BeneficiaryImportPanel({ onDone }: BeneficiaryImportPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const createAccount = useCreateAccount()

  const [file, setFile] = useState<File | null>(null)
  const [parsing, setParsing] = useState(false)
  const [validRows, setValidRows] = useState<BeneficiaryCsvRow[]>([])
  const [rowErrors, setRowErrors] = useState<CsvRowError[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [submitResult, setSubmitResult] = useState<{ ok: number; failed: number } | null>(null)

  const reset = () => {
    setFile(null)
    setValidRows([])
    setRowErrors([])
    setSubmitResult(null)
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  const handleFile = async (f: File) => {
    setFile(f)
    setSubmitResult(null)
    setParsing(true)
    try {
      const result = await parseCsvWithSchema<BeneficiaryCsvRow>(f, beneficiaryCsvSchema)
      setValidRows(result.rows)
      setRowErrors(result.errors)
    } finally {
      setParsing(false)
    }
  }

  const handleSubmit = async () => {
    setSubmitting(true)
    let ok = 0
    let failed = 0
    for (const row of validRows) {
      try {
        await createAccount.mutateAsync({
          ...row,
          registeringInstitutionId: env.backend.registeringInstitutionId,
        })
        ok += 1
      } catch {
        failed += 1
      }
    }
    setSubmitting(false)
    setSubmitResult({ ok, failed })
  }

  return (
    <div className="flex-1 overflow-auto bg-slate-50 p-6">
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="rounded-md border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[14px] font-semibold text-slate-800">Bulk import beneficiaries</h2>
              <p className="mt-1 text-[12px] text-slate-500">
                Upload a CSV with columns:{" "}
                <span className="font-mono">payeeIdentity, paymentModality, financialAddress, bankingInstitutionCode</span>.
                Each row is validated against a Zod schema before being sent to the beneficiary endpoint.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              onClick={() =>
                downloadCsvTemplate("beneficiaries_template.csv", [
                  "payeeIdentity",
                  "paymentModality",
                  "financialAddress",
                  "bankingInstitutionCode",
                ])
              }
            >
              <Download className="mr-1.5 h-3.5 w-3.5" />
              Template
            </Button>
          </div>
        </div>

        {!file && (
          <label
            htmlFor="beneficiary-csv"
            className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-300 bg-white px-6 py-10 text-center hover:border-blue-400 hover:bg-blue-50/30 transition-colors"
          >
            <Upload className="h-6 w-6 text-slate-400" />
            <p className="text-[13px] font-medium text-slate-700">Click to select a CSV file</p>
            <p className="text-[11px] text-slate-400">or drag & drop</p>
            <input
              ref={fileInputRef}
              id="beneficiary-csv"
              type="file"
              accept=".csv"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) handleFile(f)
              }}
            />
          </label>
        )}

        {file && (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-md border border-slate-200 bg-white px-4 py-3">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-slate-500" />
                <div>
                  <p className="text-[12px] font-medium text-slate-700">{file.name}</p>
                  <p className="text-[11px] text-slate-400">
                    {parsing
                      ? "Parsing..."
                      : `${validRows.length} valid · ${rowErrors.length} invalid`}
                  </p>
                </div>
              </div>
              <Button variant="ghost" size="sm" className="h-7 px-2 text-slate-500" onClick={reset}>
                <X className="h-4 w-4" />
              </Button>
            </div>

            {rowErrors.length > 0 && (
              <div className="rounded-md border border-red-200 bg-red-50 p-3">
                <p className="text-[12px] font-semibold text-red-700">
                  {rowErrors.length} row{rowErrors.length === 1 ? "" : "s"} failed validation
                </p>
                <ul className="mt-1.5 max-h-40 space-y-1 overflow-auto text-[11px] text-red-700">
                  {rowErrors.slice(0, 10).map((e) => (
                    <li key={e.rowIndex}>
                      Row {e.rowIndex}: {e.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}
                    </li>
                  ))}
                  {rowErrors.length > 10 && (
                    <li className="italic text-red-600">…and {rowErrors.length - 10} more</li>
                  )}
                </ul>
              </div>
            )}

            {submitResult ? (
              <div className="rounded-md border border-emerald-200 bg-emerald-50 p-4">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <p className="text-[12px] font-semibold text-emerald-700">
                    Import complete — {submitResult.ok} accepted, {submitResult.failed} failed
                  </p>
                </div>
                <div className="mt-3 flex gap-2">
                  <Button size="sm" className="h-8 bg-blue-600 hover:bg-blue-700 text-white text-xs" onClick={onDone}>
                    View Beneficiaries
                  </Button>
                  <Button variant="outline" size="sm" className="h-8 text-xs" onClick={reset}>
                    Upload another
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" className="h-8 text-xs" onClick={reset} disabled={submitting}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  className="h-8 bg-blue-600 hover:bg-blue-700 text-white text-xs"
                  disabled={validRows.length === 0 || parsing || submitting}
                  onClick={handleSubmit}
                >
                  {submitting ? "Submitting…" : `Submit ${validRows.length} beneficiar${validRows.length === 1 ? "y" : "ies"}`}
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function CreateAccountModal({ onClose }: { onClose: () => void }) {
  const createAccount = useCreateAccount()
  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<CreateInput>({
    resolver: zodResolver(createSchema),
    defaultValues: { paymentModality: "BANK_ACCOUNT" },
  })

  const modality = watch("paymentModality")

  const onSubmit = (data: CreateInput) => {
    createAccount.mutate(
      { ...data, registeringInstitutionId: env.backend.registeringInstitutionId },
      { onSuccess: () => onClose() }
    )
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-[15px]">Add Beneficiary Mapping</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 px-6 pb-4">
          <Field label="Functional ID" error={errors.payeeIdentity?.message}>
            <Input {...register("payeeIdentity")} className="h-9 text-xs" placeholder="e.g. BEN-KE-00101" />
          </Field>

          <Field label="Payment Modality" error={errors.paymentModality?.message}>
            <Select value={modality} onValueChange={(v) => setValue("paymentModality", v, { shouldValidate: true })}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MODALITIES.map((m) => (
                  <SelectItem key={m} value={m} className="text-xs">{m.replace(/_/g, " ")}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field label="Financial Address" error={errors.financialAddress?.message}>
            <Input {...register("financialAddress")} className="h-9 text-xs" placeholder="e.g. 0712345678@equity" />
          </Field>

          <Field label="Banking Institution Code" error={errors.bankingInstitutionCode?.message}>
            <Input {...register("bankingInstitutionCode")} className="h-9 text-xs" placeholder="e.g. EQUITY" />
          </Field>

          {createAccount.isError && (
            <p className="text-[11px] text-red-600">{(createAccount.error as Error)?.message ?? "Submit failed"}</p>
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" className="h-8 text-xs" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              className="h-8 bg-blue-600 hover:bg-blue-700 text-white text-xs"
              disabled={createAccount.isPending}
            >
              {createAccount.isPending ? "Saving…" : "Create Mapping"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <label className="text-[12px] font-semibold text-slate-600">{label}</label>
      {children}
      {error && <p className="text-[11px] text-red-600">{error}</p>}
    </div>
  )
}
