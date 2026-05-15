import type { Transfer } from "@/entities/types"
import { StatusBadge } from "@/components/StatusBadge"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

function fmtDate(ms: number) {
  if (!ms) return "—"
  return new Date(ms).toLocaleString("en-US", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", hour12: false,
  })
}

function fmt(n: number | null | undefined) {
  if (n == null) return "—"
  return n.toLocaleString()
}

export function TransferDetailModal({
  transfer,
  onClose,
}: {
  transfer: Transfer
  onClose: () => void
}) {
  const sections: { title: string; rows: [string, React.ReactNode][] }[] = [
    {
      title: "Transaction Info",
      rows: [
        ["Transaction ID", transfer.transactionId],
        ["Workflow Instance Key", String(transfer.workflowInstanceKey)],
        ["Status", <StatusBadge status={transfer.status} />],
        ["Status Detail", transfer.statusDetail ?? "—"],
        ["Direction", transfer.direction],
      ],
    },
    {
      title: "Timeline",
      rows: [
        ["Started At", fmtDate(transfer.startedAt)],
        ["Completed At", fmtDate(transfer.completedAt)],
      ],
    },
    {
      title: "Payment",
      rows: [
        ["Amount", `${transfer.currency} ${fmt(transfer.amount)}`],
        ["Currency", transfer.currency],
      ],
    },
    {
      title: "Payer",
      rows: [
        ["Payer DFSP", transfer.payerDfspId],
        ["Payer Party ID", transfer.payerPartyId],
        ["Payer ID Type", transfer.payerPartyIdType],
        ["Payer Fee", `${transfer.payerFeeCurrency ?? ""} ${fmt(transfer.payerFee)}`],
      ],
    },
    {
      title: "Payee",
      rows: [
        ["Payee DFSP", transfer.payeeDfspId],
        ["Payee Party ID", transfer.payeePartyId],
        ["Payee ID Type", transfer.payeePartyIdType],
        ["Payee Fee", `${transfer.payeeFeeCurrency ?? ""} ${fmt(transfer.payeeFee)}`],
      ],
    },
    {
      title: "Linkage",
      rows: [
        ["Batch ID", transfer.batchId ?? "—"],
        ["Client Correlation ID", transfer.clientCorrelationId ?? "—"],
      ],
    },
    ...(transfer.errorInformation
      ? [{
          title: "Error",
          rows: [["Error Information", transfer.errorInformation]] as [string, React.ReactNode][],
        }]
      : []),
  ]

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-[15px]">Transfer Details</DialogTitle>
          <p className="font-mono text-[11px] text-slate-400">{transfer.transactionId}</p>
        </DialogHeader>

        <div className="space-y-4 px-6 pb-4">
          {sections.map((section) => (
            <div key={section.title}>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                {section.title}
              </p>
              <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                {section.rows.map(([label, value]) => (
                  <div key={label} className="flex items-start gap-4 px-3 py-2">
                    <span className="w-44 flex-shrink-0 text-[12px] text-slate-500">{label}</span>
                    <span className={cn(
                      "flex-1 text-[12px] break-all font-mono text-slate-800",
                      section.title === "Error" && "font-sans text-red-600"
                    )}>
                      {value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
