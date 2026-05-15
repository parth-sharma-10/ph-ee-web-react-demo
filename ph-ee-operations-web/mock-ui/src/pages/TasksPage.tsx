import { useState } from "react"
import { type ColumnDef } from "@tanstack/react-table"
import {
  CheckCircle2,
  XCircle,
  RefreshCw,
  AlertCircle,
  Inbox,
  ShieldCheck,
} from "lucide-react"
import { useTasks, useTaskContent, useApproveTask } from "@/features/tasks/hooks/useTasks"
import { isMockMode, type JbpmTask } from "@/features/tasks/api/jbpm.api"
import { useHasAnyRole } from "@/features/auth/RoleGate"
import { DataTable } from "@/shared/ui/DataTable"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

function fmtAge(ms?: number) {
  if (!ms) return "—"
  const diff = Date.now() - ms
  const mins = Math.floor(diff / 60_000)
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  return `${days}d ago`
}

const STATUS_STYLES: Record<string, string> = {
  Reserved:   "bg-blue-50 text-blue-700 border border-blue-200",
  InProgress: "bg-amber-50 text-amber-700 border border-amber-200",
  Ready:      "bg-emerald-50 text-emerald-700 border border-emerald-200",
  Completed:  "bg-slate-100 text-slate-500 border border-slate-200",
}

export function TasksPage() {
  const [selected, setSelected] = useState<JbpmTask | null>(null)
  const isChecker = useHasAnyRole(["Admin Checker", "ROLE_ADMIN_CHECKER", "ROLE_ADMIN"])
  const tasksQuery = useTasks()

  const rows = tasksQuery.data ?? []

  const columns: ColumnDef<JbpmTask>[] = [
    {
      id: "task-id",
      header: "Task ID",
      cell: ({ row }) => (
        <span className="font-mono text-[12px] font-semibold text-blue-600">
          #{row.original["task-id"]}
        </span>
      ),
    },
    {
      id: "task-name",
      header: "Task",
      cell: ({ row }) => (
        <div>
          <div className="text-[12px] font-medium text-slate-700">{row.original["task-name"]}</div>
          {row.original["task-subject"] && (
            <div className="mt-0.5 text-[11px] text-slate-400">{row.original["task-subject"]}</div>
          )}
        </div>
      ),
    },
    {
      id: "task-status",
      header: "Status",
      cell: ({ row }) => (
        <span className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${STATUS_STYLES[row.original["task-status"]] ?? "bg-slate-100 text-slate-600 border border-slate-200"}`}>
          {row.original["task-status"]}
        </span>
      ),
    },
    {
      id: "task-actual-owner",
      header: "Owner",
      cell: ({ row }) => (
        <span className="text-[12px] text-slate-600">{row.original["task-actual-owner"] ?? "—"}</span>
      ),
    },
    {
      id: "task-created-on",
      header: "Created",
      cell: ({ row }) => (
        <span className="text-[12px] text-slate-500">{fmtAge(row.original["task-created-on"])}</span>
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-[11px] text-blue-600 hover:bg-blue-50"
          onClick={(e) => {
            e.stopPropagation()
            setSelected(row.original)
          }}
        >
          Review
        </Button>
      ),
    },
  ]

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
        <div>
          <h1 className="flex items-center gap-2 text-[18px] font-semibold text-slate-800">
            <ShieldCheck className="h-4 w-4 text-blue-600" />
            Approval Queue
          </h1>
          <p className="mt-0.5 text-[12px] text-slate-400">
            JBPM tasks awaiting Admin Checker approval
            {isMockMode() && (
              <span className="ml-2 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 border border-amber-200">
                MOCK MODE
              </span>
            )}
          </p>
        </div>
        <Button variant="ghost" size="sm" className="h-8 px-2 text-slate-400 hover:text-slate-600" onClick={() => tasksQuery.refetch()}>
          <RefreshCw className="h-3.5 w-3.5" />
        </Button>
      </div>

      <div className="flex-1 overflow-auto">
        {tasksQuery.isError ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <AlertCircle className="h-5 w-5 text-red-500 mb-2" />
            <p className="text-sm font-semibold text-slate-700">Failed to load tasks</p>
            <p className="mt-1 text-[11px] text-slate-400">{(tasksQuery.error as Error)?.message}</p>
          </div>
        ) : rows.length === 0 && !tasksQuery.isLoading ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Inbox className="h-6 w-6 text-slate-300 mb-2" />
            <p className="text-sm font-semibold text-slate-700">No pending tasks</p>
            <p className="mt-1 text-[11px] text-slate-400">All approvals are up to date.</p>
          </div>
        ) : (
          <DataTable<JbpmTask>
            data={rows}
            columns={columns}
            loading={tasksQuery.isLoading}
            emptyMessage="No pending tasks."
          />
        )}
      </div>

      <div className="border-t border-slate-100 px-6 py-2 text-[11px] text-slate-400">
        Showing {rows.length} task{rows.length === 1 ? "" : "s"}
      </div>

      {selected && (
        <TaskReviewModal
          task={selected}
          canApprove={isChecker}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  )
}

interface TaskReviewModalProps {
  task: JbpmTask
  canApprove: boolean
  onClose: () => void
}

function TaskReviewModal({ task, canApprove, onClose }: TaskReviewModalProps) {
  const contentQuery = useTaskContent(task["task-id"])
  const approve = useApproveTask()

  const handle = (approved: boolean) => {
    approve.mutate(
      { taskId: task["task-id"], approved },
      { onSuccess: () => onClose() }
    )
  }

  const content = contentQuery.data ?? {}
  const entries = Object.entries(content)

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-[15px]">
            Review Task #{task["task-id"]}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 px-6 pb-4">
          <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Task</p>
            <p className="mt-0.5 text-[13px] font-medium text-slate-700">{task["task-name"]}</p>
            {task["task-description"] && (
              <p className="mt-1 text-[11px] text-slate-500">{task["task-description"]}</p>
            )}
          </div>

          <div>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Payload</p>
            {contentQuery.isLoading ? (
              <p className="text-[12px] text-slate-400">Loading…</p>
            ) : entries.length === 0 ? (
              <p className="text-[12px] text-slate-400">No content.</p>
            ) : (
              <dl className="divide-y divide-slate-100 rounded-md border border-slate-200 bg-white">
                {entries.map(([k, v]) => (
                  <div key={k} className="flex items-start gap-2 px-3 py-1.5">
                    <dt className="w-28 flex-shrink-0 text-[11px] font-semibold text-slate-500">{k}</dt>
                    <dd className="text-[12px] font-mono text-slate-700">{String(v)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>

          {approve.isError && (
            <p className="text-[11px] text-red-600">{(approve.error as Error)?.message ?? "Action failed"}</p>
          )}

          {canApprove ? (
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                onClick={onClose}
                disabled={approve.isPending}
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                className="h-8 bg-red-600 hover:bg-red-700 text-white text-xs"
                onClick={() => handle(false)}
                disabled={approve.isPending}
              >
                <XCircle className="mr-1.5 h-3.5 w-3.5" />
                Reject
              </Button>
              <Button
                type="button"
                size="sm"
                className="h-8 bg-emerald-600 hover:bg-emerald-700 text-white text-xs"
                onClick={() => handle(true)}
                disabled={approve.isPending}
              >
                <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                Approve
              </Button>
            </div>
          ) : (
            <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-700">
              Only Admin Checker role can approve or reject tasks.
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
