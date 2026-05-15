import { useRef } from "react"
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table"
import { useVirtualizer } from "@tanstack/react-virtual"
import { Search } from "lucide-react"
import { cn } from "@/lib/utils"

interface DataTableProps<T> {
  data: T[]
  columns: ColumnDef<T>[]
  onRowClick?: (row: T) => void
  emptyMessage?: string
  loading?: boolean
  /** Enable row virtualization for very large datasets. Default false. */
  virtualize?: boolean
  /** Estimated row height in pixels for virtualization. Default 44. */
  rowHeight?: number
  /** Max height of the scrollable container when virtualized. */
  maxHeight?: number
  /** Native title (tooltip) shown on hover. Useful for the "Click for more info" hint. */
  rowTitle?: (row: T) => string | undefined
  /** Disable zebra striping. Default false (stripes are on). */
  unstriped?: boolean
}

export function DataTable<T>({
  data,
  columns,
  onRowClick,
  emptyMessage = "No records found.",
  loading = false,
  virtualize = false,
  rowHeight = 44,
  maxHeight = 600,
  rowTitle,
  unstriped = false,
}: DataTableProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null)
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
  })

  const rows = table.getRowModel().rows

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => containerRef.current,
    estimateSize: () => rowHeight,
    overscan: 8,
  })

  if (loading) {
    return (
      <div className="space-y-1.5 p-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-11 w-full animate-pulse rounded-md bg-slate-100" />
        ))}
      </div>
    )
  }

  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50">
          <Search className="h-5 w-5 text-slate-300" />
        </div>
        <p className="text-sm font-medium text-slate-500">{emptyMessage}</p>
      </div>
    )
  }

  if (virtualize) {
    return (
      <div
        ref={containerRef}
        className="relative overflow-auto"
        style={{ maxHeight }}
      >
        <table className="w-full">
          <thead className="sticky top-0 z-10 bg-slate-50">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id} className="border-b border-slate-200">
                {hg.headers.map((header) => (
                  <th
                    key={header.id}
                    className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                  >
                    {flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody style={{ height: virtualizer.getTotalSize() }}>
            {virtualizer.getVirtualItems().map((vRow) => {
              const row = rows[vRow.index]
              const isOdd = vRow.index % 2 === 1
              return (
                <tr
                  key={row.id}
                  data-index={vRow.index}
                  ref={(el) => virtualizer.measureElement(el)}
                  onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                  title={rowTitle?.(row.original)}
                  className={cn(
                    "absolute left-0 right-0 border-b border-slate-100 transition-colors",
                    !unstriped && isOdd && "bg-slate-50/50",
                    onRowClick && "cursor-pointer hover:bg-blue-50/60",
                    !onRowClick && "hover:bg-slate-100/60"
                  )}
                  style={{ transform: `translateY(${vRow.start}px)` }}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-3 text-[12px] text-slate-700">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <div className="overflow-auto">
      <table className="w-full">
        <thead className="bg-slate-50">
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id} className="border-b border-slate-200">
              {hg.headers.map((header) => (
                <th
                  key={header.id}
                  className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                >
                  {flexRender(header.column.columnDef.header, header.getContext())}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {rows.map((row, idx) => {
            const isOdd = idx % 2 === 1
            return (
              <tr
                key={row.id}
                onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                title={rowTitle?.(row.original)}
                className={cn(
                  "border-b border-slate-100 transition-colors last:border-0",
                  !unstriped && isOdd && "bg-slate-50/50",
                  onRowClick && "cursor-pointer hover:bg-blue-50/60",
                  !onRowClick && "hover:bg-slate-100/60"
                )}
              >
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="px-4 py-3 text-[12px] text-slate-700">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
