import { cn } from "@/lib/utils"

const statusConfig: Record<
  string,
  { label: string; classes: string; dot: string }
> = {
  COMPLETED:  { label: "Completed",  classes: "bg-emerald-50 text-emerald-700 border-emerald-200", dot: "bg-emerald-500" },
  FAILED:     { label: "Failed",     classes: "bg-red-50 text-red-700 border-red-200",             dot: "bg-red-500" },
  PROCESSING: { label: "Processing", classes: "bg-blue-50 text-blue-700 border-blue-200",           dot: "bg-blue-500" },
  PENDING:    { label: "Pending",    classes: "bg-amber-50 text-amber-700 border-amber-200",        dot: "bg-amber-500" },
  PARTIAL:    { label: "Partial",    classes: "bg-orange-50 text-orange-700 border-orange-200",     dot: "bg-orange-500" },
  ACTIVE:     { label: "Active",     classes: "bg-emerald-50 text-emerald-700 border-emerald-200", dot: "bg-emerald-500" },
  EXPIRED:    { label: "Expired",    classes: "bg-slate-100 text-slate-500 border-slate-200",       dot: "bg-slate-400" },
  REDEEMED:   { label: "Redeemed",   classes: "bg-purple-50 text-purple-700 border-purple-200",    dot: "bg-purple-500" },
  UTILIZED:   { label: "Utilized",   classes: "bg-purple-50 text-purple-700 border-purple-200",    dot: "bg-purple-500" },
  SUSPENDED:  { label: "Suspended",  classes: "bg-rose-50 text-rose-700 border-rose-200",          dot: "bg-rose-500" },
  CANCELLED:  { label: "Cancelled",  classes: "bg-rose-50 text-rose-700 border-rose-200",          dot: "bg-rose-500" },
  INACTIVE:   { label: "Inactive",   classes: "bg-slate-100 text-slate-500 border-slate-200",      dot: "bg-slate-400" },
}

interface StatusBadgeProps {
  status: string
  className?: string
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = statusConfig[status] ?? {
    label: status,
    classes: "bg-slate-100 text-slate-600 border-slate-200",
    dot: "bg-slate-400",
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium",
        config.classes,
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", config.dot)} />
      {config.label}
    </span>
  )
}
