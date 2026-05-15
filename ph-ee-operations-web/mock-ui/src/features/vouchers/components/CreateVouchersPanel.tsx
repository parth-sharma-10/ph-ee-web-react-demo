import { useRef, useState } from "react"
import { Upload, Download, Send, X, AlertCircle } from "lucide-react"
import { z } from "zod"
import { useCreateVouchers } from "@/features/vouchers/hooks/useVouchers"
import { parseCsvWithSchema, downloadCsvTemplate, type CsvRowError } from "@/shared/lib/csv"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { VoucherInstruction } from "@/entities/types"
import { cn } from "@/lib/utils"

const voucherRowSchema = z.object({
  instructionID: z.string().min(1),
  groupCode: z.string().min(1),
  currency: z.string().length(3),
  amount: z.coerce.number().positive(),
  expiry: z.string().optional().nullable(),
  payeeFunctionalID: z.string().min(1),
  narration: z.string().optional().nullable(),
})

type VoucherRow = z.infer<typeof voucherRowSchema>

const TEMPLATE_COLUMNS = [
  "instructionID",
  "groupCode",
  "currency",
  "amount",
  "expiry",
  "payeeFunctionalID",
  "narration",
]

export function CreateVouchersPanel() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [fileName, setFileName] = useState<string | null>(null)
  const [rows, setRows]         = useState<VoucherRow[]>([])
  const [errors, setErrors]     = useState<CsvRowError[]>([])
  const [parsing, setParsing]   = useState(false)

  const createVouchers = useCreateVouchers()

  const handleFile = async (file: File) => {
    setFileName(file.name)
    setParsing(true)
    try {
      const result = await parseCsvWithSchema(file, voucherRowSchema)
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
    const payload: VoucherInstruction[] = rows.map((r) => ({
      instructionID: r.instructionID,
      groupCode: r.groupCode,
      currency: r.currency,
      amount: r.amount,
      expiry: r.expiry ?? null,
      payeeFunctionalID: r.payeeFunctionalID,
      narration: r.narration ?? null,
    }))
    createVouchers.mutate({ payload }, { onSuccess: () => clear() })
  }

  const clear = () => {
    setFileName(null)
    setRows([])
    setErrors([])
  }

  const isReady = rows.length > 0 && errors.length === 0

  return (
    <div className="p-6 space-y-4">
      {!fileName && (
        <>
          <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-3">
            <div>
              <p className="text-[13px] font-semibold text-slate-700">Download Template</p>
              <p className="text-[11px] text-slate-400">
                Required: instructionID, groupCode, currency, amount, payeeFunctionalID
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              onClick={() => downloadCsvTemplate("voucher-template.csv", TEMPLATE_COLUMNS)}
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
              Drag & drop your voucher CSV file here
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
                    {["#", "Instruction ID", "Group", "Functional ID", "Currency", "Amount"].map((h) => (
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
                      <TableCell className="py-2.5 font-mono text-[12px]">{r.instructionID}</TableCell>
                      <TableCell className="py-2.5 text-[12px]">{r.groupCode}</TableCell>
                      <TableCell className="py-2.5 font-mono text-[12px]">{r.payeeFunctionalID}</TableCell>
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
            {createVouchers.isError && (
              <p className="text-[11px] text-red-600 mr-auto">
                {(createVouchers.error as Error)?.message ?? "Submit failed"}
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
              disabled={!isReady || createVouchers.isPending}
              onClick={handleSubmit}
            >
              {createVouchers.isPending ? (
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
