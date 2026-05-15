import { Layers, Clock, CheckCircle2, XCircle } from "lucide-react"
import type { BatchData } from "@/entities/types"
import { StatusBadge } from "@/components/StatusBadge"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

function fmtDate(v: string | null) {
  if (!v) return "—"
  const d = new Date(v)
  if (isNaN(d.getTime())) return v
  return d.toLocaleString("en-US", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", hour12: false,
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

export function BatchDetailModal({
  batch,
  onClose,
  onViewSubBatches,
}: {
  batch: BatchData
  onClose: () => void
  onViewSubBatches?: (batch: BatchData) => void
}) {
  const status = deriveStatus(batch)
  const sections: { title: string; rows: [string, React.ReactNode][] }[] = [
    {
      title: "Batch Info",
      rows: [
        ["Batch ID", batch.batchId],
        ["Request File", batch.requestFile],
        ["Status", <StatusBadge status={status} />],
        ["Payment Mode", batch.paymentMode ?? "—"],
        ["Correlation ID", batch.correlationId],
      ],
    },
    {
      title: "Counts",
      rows: [
        ["Total Transactions", fmt(batch.totalTransactions)],
        ["Completed", fmt(batch.completed)],
        ["Failed", fmt(batch.failed)],
        ["Ongoing", fmt(batch.ongoing)],
      ],
    },
    {
      title: "Amounts",
      rows: [
        ["Total Amount", fmt(batch.totalAmount)],
        ["Completed Amount", fmt(batch.completedAmount)],
        ["Failed Amount", fmt(batch.failedAmount)],
        ["Approved Amount", fmt(batch.approvedAmount)],
      ],
    },
    {
      title: "Source",
      rows: [
        ["Source Ministry", batch.registeringInstitutionId?.replace(/_/g, " ") ?? "—"],
        ["Payer FSP", batch.payerFsp ?? "—"],
      ],
    },
    {
      title: "Timeline",
      rows: [
        ["Started At", fmtDate(batch.startedAt)],
        ["Completed At", fmtDate(batch.completedAt)],
        ["Result Generated At", fmtDate(batch.resultGeneratedAt)],
      ],
    },
  ]

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-[15px]">Batch Details</DialogTitle>
          <p className="font-mono text-[11px] text-slate-400">{batch.batchId}</p>
        </DialogHeader>

        <div className="space-y-4 px-6 pb-4">
          {/* Quick stats */}
          <div className="grid grid-cols-4 gap-2">
            {[
              { label: "Total", value: batch.totalTransactions, icon: Layers, color: "text-slate-700", bg: "bg-slate-100" },
              { label: "Done", value: batch.completed, icon: CheckCircle2, color: "text-emerald-700", bg: "bg-emerald-50" },
              { label: "Failed", value: batch.failed, icon: XCircle, color: "text-red-700", bg: "bg-red-50" },
              { label: "Ongoing", value: batch.ongoing, icon: Clock, color: "text-blue-700", bg: "bg-blue-50" },
            ].map((s) => {
              const Icon = s.icon
              return (
                <div key={s.label} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2">
                  <div className={cn("flex h-7 w-7 items-center justify-center rounded-md flex-shrink-0", s.bg)}>
                    <Icon className={cn("h-3.5 w-3.5", s.color)} />
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-slate-400">{s.label}</p>
                    <p className={cn("text-sm font-bold", s.color)}>{fmt(s.value)}</p>
                  </div>
                </div>
              )
            })}
          </div>

          {sections.map((section) => (
            <div key={section.title}>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                {section.title}
              </p>
              <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                {section.rows.map(([label, value]) => (
                  <div key={label} className="flex items-start gap-4 px-3 py-2">
                    <span className="w-44 flex-shrink-0 text-[12px] text-slate-500">{label}</span>
                    <span className="flex-1 text-[12px] font-mono text-slate-800 break-all">
                      {value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {onViewSubBatches && (
            <div className="flex justify-end pt-2">
              <button
                onClick={() => onViewSubBatches(batch)}
                className="text-[12px] font-medium text-blue-600 hover:text-blue-700"
              >
                View Sub-batches →
              </button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
