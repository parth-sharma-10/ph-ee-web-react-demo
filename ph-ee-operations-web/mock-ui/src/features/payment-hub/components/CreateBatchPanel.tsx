import { useRef, useState } from "react"
import { Upload, Download, Send, X, AlertCircle } from "lucide-react"
import { z } from "zod"
import { useCreateBatch } from "@/features/payment-hub/hooks/useBatches"
import { parseCsvWithSchema, downloadCsvTemplate, type CsvRowError } from "@/shared/lib/csv"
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { BatchInstruction } from "@/entities/types"
import { cn } from "@/lib/utils"

// Zod schema matching the BatchInstruction model
const batchRowSchema = z.object({
  requestId: z.string().min(1),
  payeeFunctionalId: z.string().min(1),
  paymentMode: z.string().min(1),
  currency: z.string().length(3),
  amount: z.coerce.number().positive(),
  descriptionText: z.string().optional().nullable(),
})

type BatchRow = z.infer<typeof batchRowSchema>

const TEMPLATE_COLUMNS = [
  "requestId",
  "payeeFunctionalId",
  "paymentMode",
  "currency",
  "amount",
  "descriptionText",
]

const PURPOSES = [
  { value: "G2P_DISBURSEMENT", label: "G2P Disbursement" },
  { value: "P2G_PAYMENT",     label: "P2G Payment" },
  { value: "DFSP_BULK",       label: "DFSP Bulk" },
]

export function CreateBatchPanel() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [purpose, setPurpose]     = useState("G2P_DISBURSEMENT")
  const [programId, setProgramId] = useState("")
  const [fileName, setFileName]   = useState<string | null>(null)
  const [rows, setRows]           = useState<BatchRow[]>([])
  const [errors, setErrors]       = useState<CsvRowError[]>([])
  const [parsing, setParsing]     = useState(false)

  const createBatch = useCreateBatch()

  const handleFile = async (file: File) => {
    setFileName(file.name)
    setParsing(true)
    try {
      const result = await parseCsvWithSchema(file, batchRowSchema)
      setRows(result.rows)
      setErrors(result.errors)
    } catch (err) {
      setErrors([{ rowIndex: 0, raw: {}, issues: [{ code: "custom", message: String(err), path: [] }] }])
    } finally {
      setParsing(false)
    }
  }

  const handleSubmit = () => {
    if (rows.length === 0) return
    const payload: BatchInstruction[] = rows.map((r) => ({
      requestId: r.requestId,
      paymentMode: r.paymentMode,
      currency: r.currency,
      amount: r.amount,
      descriptionText: r.descriptionText ?? null,
      creditParty: [{ key: "PAYEE_FUNCTIONAL_ID", value: r.payeeFunctionalId }],
    }))

    createBatch.mutate(
      { payload, purpose, programId: programId || undefined },
      {
        onSuccess: () => clear(),
      }
    )
  }

  const clear = () => {
    setFileName(null)
    setRows([])
    setErrors([])
  }

  const isReady = rows.length > 0 && errors.length === 0

  return (
    <div className="p-6 space-y-4">
      {/* Config row */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-[12px] font-semibold text-slate-600">Purpose</label>
          <Select value={purpose} onValueChange={setPurpose}>
            <SelectTrigger className="mt-1 h-9 border-slate-300 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PURPOSES.map((p) => (
                <SelectItem key={p.value} value={p.value} className="text-xs">
                  {p.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <label className="text-[12px] font-semibold text-slate-600">
            Program ID <span className="font-normal text-slate-400">(G2P only)</span>
          </label>
          <Input
            value={programId}
            onChange={(e) => setProgramId(e.target.value)}
            placeholder="e.g. PROG-PMKISAN-001"
            className="mt-1 h-9 border-slate-300 text-xs"
          />
        </div>
      </div>

      {/* Template + drop zone */}
      {!fileName && (
        <>
          <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-3">
            <div>
              <p className="text-[13px] font-semibold text-slate-700">Download Template</p>
              <p className="text-[11px] text-slate-400">
                Required columns: {TEMPLATE_COLUMNS.slice(0, 5).join(", ")}…
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              onClick={() => downloadCsvTemplate("batch-template.csv", TEMPLATE_COLUMNS)}
            >
              <Download className="mr-1.5 h-3.5 w-3.5" />
              Template.csv
            </Button>
          </div>

          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              const f = e.dataTransfer.files[0]
              if (f) handleFile(f)
            }}
            onClick={() => fileRef.current?.click()}
            className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-white px-8 py-12 text-center transition-colors hover:border-blue-400 hover:bg-blue-50/40"
          >
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50">
              <Upload className="h-5 w-5 text-slate-400" />
            </div>
            <p className="text-[14px] font-semibold text-slate-700">
              Drag & drop your batch CSV file here
            </p>
            <p className="mt-1 text-[12px] text-slate-400">or click to browse</p>
            <input
              ref={fileRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) handleFile(f)
              }}
            />
          </div>
        </>
      )}

      {/* Preview */}
      {fileName && (
        <>
          <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded bg-blue-50">
                <Upload className="h-4 w-4 text-blue-600" />
              </div>
              <div>
                <p className="text-[13px] font-semibold text-slate-800">{fileName}</p>
                <p className="text-[11px] text-slate-400">
                  {parsing ? "Parsing…" : `${rows.length} valid rows · ${errors.length} errors`}
                </p>
              </div>
            </div>
            <button onClick={clear} className="text-slate-400 hover:text-slate-600">
              <X className="h-4 w-4" />
            </button>
          </div>

          {errors.length > 0 && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3">
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-500" />
                <div className="text-[12px]">
                  <p className="font-semibold text-red-700">{errors.length} row(s) failed validation</p>
                  <ul className="mt-1 space-y-0.5 text-red-600">
                    {errors.slice(0, 3).map((e, i) => (
                      <li key={i}>
                        Row {e.rowIndex}: {e.issues.map((iss) => iss.message).join(", ")}
                      </li>
                    ))}
                    {errors.length > 3 && <li>…and {errors.length - 3} more</li>}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {rows.length > 0 && (
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50 hover:bg-slate-50">
                    {["#", "Request ID", "Payee Functional ID", "Mode", "Currency", "Amount"].map((h) => (
                      <TableHead key={h} className="py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500 first:pl-6">
                        {h}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.slice(0, 50).map((r, i) => (
                    <TableRow key={i} className="border-b border-slate-100 last:border-0">
                      <TableCell className="pl-6 py-2.5 text-[12px] text-slate-400">{i + 1}</TableCell>
                      <TableCell className="py-2.5 font-mono text-[12px]">{r.requestId}</TableCell>
                      <TableCell className="py-2.5 font-mono text-[12px]">{r.payeeFunctionalId}</TableCell>
                      <TableCell className="py-2.5 text-[12px]">{r.paymentMode}</TableCell>
                      <TableCell className="py-2.5 text-[12px]">{r.currency}</TableCell>
                      <TableCell className="py-2.5 text-[12px] font-semibold">
                        {r.amount.toLocaleString()}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {rows.length > 50 && (
                <p className="px-6 py-2 text-[11px] text-slate-400 border-t border-slate-100">
                  Showing first 50 of {rows.length} rows
                </p>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-3">
            {createBatch.isError && (
              <p className="text-[11px] text-red-600 mr-auto">
                {(createBatch.error as Error)?.message ?? "Submit failed"}
              </p>
            )}
            <Button variant="outline" size="sm" className="h-8 text-xs" onClick={clear}>
              Clear Data
            </Button>
            <Button
              size="sm"
              className={cn(
                "h-8 text-xs text-white",
                isReady ? "bg-blue-600 hover:bg-blue-700" : "bg-slate-300 cursor-not-allowed"
              )}
              disabled={!isReady || createBatch.isPending}
              onClick={handleSubmit}
            >
              {createBatch.isPending ? (
                <span className="flex items-center gap-1.5">
                  <span className="h-3 w-3 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Submitting…
                </span>
              ) : (
                <>
                  <Send className="mr-1.5 h-3.5 w-3.5" />
                  Send Data
                </>
              )}
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
