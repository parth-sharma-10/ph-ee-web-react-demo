import { useMemo, useState } from "react"
import { type ColumnDef } from "@tanstack/react-table"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import {
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  AlertCircle,
  Settings2,
} from "lucide-react"
import {
  useG2pPayments,
  useGovernmentEntities,
  usePrograms,
  usePayerDfsps,
  useCreateG2pPayment,
  useUpdateG2pPayment,
  useDeleteG2pPayment,
  isG2pMockMode,
} from "@/features/configuration/hooks/useG2pConfig"
import { useHasAnyRole, RoleGate } from "@/features/auth/RoleGate"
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
import { cn } from "@/lib/utils"
import type { G2pPaymentConfig } from "@/entities/types"

type Tab = "list" | "create"

const MODALITIES = ["BANK_ACCOUNT", "MOBILE_MONEY", "VOUCHER", "WALLET"]

const configSchema = z.object({
  programId: z.string().min(1, "Program is required"),
  governmentEntityId: z.string().min(1, "Government entity is required"),
  payerDfspId: z.string().min(1, "Payer DFSP is required"),
  paymentModality: z.string().min(1, "Modality is required"),
  budgetAccount: z.string().optional(),
})

type ConfigInput = z.infer<typeof configSchema>

const modalityColors: Record<string, string> = {
  BANK_ACCOUNT: "bg-blue-50 text-blue-700",
  MOBILE_MONEY: "bg-emerald-50 text-emerald-700",
  VOUCHER:      "bg-violet-50 text-violet-700",
  WALLET:       "bg-amber-50 text-amber-700",
}

export function ConfigurationPage() {
  const [tab, setTab] = useState<Tab>("list")
  const [editing, setEditing] = useState<G2pPaymentConfig | null>(null)

  const isAdmin = useHasAnyRole(["Admin Maker", "ROLE_ADMIN_MAKER", "ROLE_ADMIN"])
  const paymentsQuery = useG2pPayments()
  const govQuery      = useGovernmentEntities()
  const progQuery     = usePrograms()
  const dfspQuery     = usePayerDfsps()
  const deleteMut     = useDeleteG2pPayment()

  const govMap  = useMemo(() => new Map((govQuery.data ?? []).map((e) => [String(e.id), e.name])), [govQuery.data])
  const progMap = useMemo(() => new Map((progQuery.data ?? []).map((p) => [String(p.id), p.name])), [progQuery.data])
  const dfspMap = useMemo(() => new Map((dfspQuery.data ?? []).map((d) => [String(d.id), d.name])), [dfspQuery.data])

  const rows = paymentsQuery.data ?? []

  const columns: ColumnDef<G2pPaymentConfig>[] = [
    {
      id: "id",
      header: "ID",
      cell: ({ row }) => (
        <span className="font-mono text-[12px] font-semibold text-blue-600">#{row.original.id}</span>
      ),
    },
    {
      id: "program",
      header: "Programme",
      cell: ({ row }) => (
        <span className="text-[12px] text-slate-700">{progMap.get(String(row.original.programId)) ?? `#${row.original.programId}`}</span>
      ),
    },
    {
      id: "gov",
      header: "Government Entity",
      cell: ({ row }) => (
        <span className="text-[12px] text-slate-700">{govMap.get(String(row.original.governmentEntityId)) ?? `#${row.original.governmentEntityId}`}</span>
      ),
    },
    {
      id: "dfsp",
      header: "Payer DFSP",
      cell: ({ row }) => (
        <span className="text-[12px] text-slate-700">{dfspMap.get(String(row.original.payerDfspId)) ?? row.original.payerDfspId}</span>
      ),
    },
    {
      id: "modality",
      header: "Modality",
      cell: ({ row }) => {
        const m = row.original.paymentModality ?? "—"
        return (
          <span className={cn("rounded px-2 py-0.5 text-[11px] font-medium", modalityColors[m] ?? "bg-slate-100 text-slate-600")}>
            {m.replace(/_/g, " ")}
          </span>
        )
      },
    },
    {
      id: "budgetAccount",
      header: "Budget Account",
      cell: ({ row }) => (
        <span className="font-mono text-[12px] text-slate-600">{row.original.budgetAccount ?? "—"}</span>
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <RoleGate anyOf={["Admin Maker", "ROLE_ADMIN_MAKER", "ROLE_ADMIN"]}>
          <div className="flex items-center justify-end gap-1">
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-[11px] text-slate-500 hover:bg-slate-100 hover:text-slate-700"
              onClick={(e) => { e.stopPropagation(); setEditing(row.original) }}
            >
              <Pencil className="h-3 w-3" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-[11px] text-red-500 hover:bg-red-50 hover:text-red-700"
              onClick={(e) => {
                e.stopPropagation()
                if (confirm(`Delete configuration #${row.original.id}?`)) {
                  deleteMut.mutate(row.original.id)
                }
              }}
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        </RoleGate>
      ),
    },
  ]

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
        <div>
          <h1 className="flex items-center gap-2 text-[18px] font-semibold text-slate-800">
            <Settings2 className="h-4 w-4 text-blue-600" />
            G2P Payment Configuration
          </h1>
          <p className="mt-0.5 text-[12px] text-slate-400">
            Programme → Government Entity → Payer DFSP mappings
            {isG2pMockMode() && (
              <span className="ml-2 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 border border-amber-200">
                MOCK MODE
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" className="h-8 px-2 text-slate-400 hover:text-slate-600" onClick={() => paymentsQuery.refetch()}>
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>
          {isAdmin && (
            <Button
              size="sm"
              className="h-8 bg-blue-600 hover:bg-blue-700 text-white text-xs"
              onClick={() => setTab("create")}
            >
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              New Configuration
            </Button>
          )}
        </div>
      </div>

      {/* Section filter (mirrors Angular's g2p-section-filter) */}
      <div className="flex items-center gap-1 border-b border-slate-200 bg-white px-6">
        {(["list", "create"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              "border-b-2 px-4 py-2.5 text-[12px] font-medium transition-colors",
              tab === t
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-slate-500 hover:text-slate-700"
            )}
          >
            {t === "list" ? "G2P Payment" : "Create"}
          </button>
        ))}
      </div>

      {tab === "list" ? (
        <>
          <div className="flex-1 overflow-auto">
            {paymentsQuery.isError ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <AlertCircle className="h-5 w-5 text-red-500 mb-2" />
                <p className="text-sm font-semibold text-slate-700">Failed to load configurations</p>
                <p className="mt-1 text-[11px] text-slate-400">{(paymentsQuery.error as Error)?.message}</p>
              </div>
            ) : (
              <DataTable<G2pPaymentConfig>
                data={rows}
                columns={columns}
                loading={paymentsQuery.isLoading}
                emptyMessage="No configurations yet. Create one to get started."
              />
            )}
          </div>
          <div className="border-t border-slate-100 px-6 py-2 text-[11px] text-slate-400">
            Showing {rows.length} configuration{rows.length === 1 ? "" : "s"}
          </div>
        </>
      ) : (
        <div className="flex-1 overflow-auto bg-slate-50">
          <div className="mx-auto max-w-2xl p-6">
            <div className="rounded-md border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-1 text-[14px] font-semibold text-slate-700">Create G2P Configuration</h2>
              <p className="mb-5 text-[12px] text-slate-400">
                Bind a programme to a government entity and a payer DFSP.
              </p>
              <ConfigForm
                onSuccess={() => setTab("list")}
                onCancel={() => setTab("list")}
              />
            </div>
          </div>
        </div>
      )}

      {editing && (
        <Dialog open onOpenChange={(open) => !open && setEditing(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="text-[15px]">Edit Configuration #{editing.id}</DialogTitle>
            </DialogHeader>
            <div className="px-6 pb-4">
              <ConfigForm
                initial={editing}
                onSuccess={() => setEditing(null)}
                onCancel={() => setEditing(null)}
              />
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}

interface ConfigFormProps {
  initial?: G2pPaymentConfig
  onSuccess: () => void
  onCancel: () => void
}

function ConfigForm({ initial, onSuccess, onCancel }: ConfigFormProps) {
  const govQuery   = useGovernmentEntities()
  const progQuery  = usePrograms()
  const dfspQuery  = usePayerDfsps()
  const createMut  = useCreateG2pPayment()
  const updateMut  = useUpdateG2pPayment()

  const isEdit  = !!initial
  const pending = createMut.isPending || updateMut.isPending
  const error   = (createMut.error ?? updateMut.error) as Error | null

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ConfigInput>({
    resolver: zodResolver(configSchema),
    defaultValues: {
      programId:          initial ? String(initial.programId) : "",
      governmentEntityId: initial ? String(initial.governmentEntityId) : "",
      payerDfspId:        initial ? String(initial.payerDfspId) : "",
      paymentModality:    initial?.paymentModality ?? "BANK_ACCOUNT",
      budgetAccount:      initial?.budgetAccount ?? "",
    },
  })

  const onSubmit = (data: ConfigInput) => {
    const payload: Partial<G2pPaymentConfig> = {
      programId:          data.programId,
      governmentEntityId: data.governmentEntityId,
      payerDfspId:        data.payerDfspId,
      paymentModality:    data.paymentModality,
      budgetAccount:      data.budgetAccount,
    }
    if (isEdit && initial) {
      updateMut.mutate({ id: initial.id, payload }, { onSuccess })
    } else {
      createMut.mutate(payload, { onSuccess })
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <Field label="Programme" error={errors.programId?.message}>
        <Select value={watch("programId")} onValueChange={(v) => setValue("programId", v, { shouldValidate: true })}>
          <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="Select a programme" /></SelectTrigger>
          <SelectContent>
            {(progQuery.data ?? []).map((p) => (
              <SelectItem key={p.id} value={String(p.id)} className="text-xs">{p.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <Field label="Government Entity" error={errors.governmentEntityId?.message}>
        <Select value={watch("governmentEntityId")} onValueChange={(v) => setValue("governmentEntityId", v, { shouldValidate: true })}>
          <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="Select an entity" /></SelectTrigger>
          <SelectContent>
            {(govQuery.data ?? []).map((g) => (
              <SelectItem key={g.id} value={String(g.id)} className="text-xs">{g.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <Field label="Payer DFSP" error={errors.payerDfspId?.message}>
        <Select value={watch("payerDfspId")} onValueChange={(v) => setValue("payerDfspId", v, { shouldValidate: true })}>
          <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="Select a DFSP" /></SelectTrigger>
          <SelectContent>
            {(dfspQuery.data ?? []).map((d) => (
              <SelectItem key={d.id} value={String(d.id)} className="text-xs">{d.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <Field label="Payment Modality" error={errors.paymentModality?.message}>
        <Select value={watch("paymentModality")} onValueChange={(v) => setValue("paymentModality", v, { shouldValidate: true })}>
          <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            {MODALITIES.map((m) => (
              <SelectItem key={m} value={m} className="text-xs">{m.replace(/_/g, " ")}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <Field label="Budget Account (optional)" error={errors.budgetAccount?.message}>
        <Input {...register("budgetAccount")} className="h-9 text-xs" placeholder="e.g. ACC-1001" />
      </Field>

      {error && (
        <p className="text-[11px] text-red-600">{error.message ?? "Save failed"}</p>
      )}

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" size="sm" className="h-8 text-xs" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button
          type="submit"
          size="sm"
          className="h-8 bg-blue-600 hover:bg-blue-700 text-white text-xs"
          disabled={pending}
        >
          {pending ? "Saving…" : isEdit ? "Save Changes" : "Create Configuration"}
        </Button>
      </div>
    </form>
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
