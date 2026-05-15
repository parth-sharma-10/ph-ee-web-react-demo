import Papa from "papaparse"
import type { ZodSchema, ZodIssue } from "zod"

export interface CsvParseResult<T> {
  rows: T[]
  errors: CsvRowError[]
  totalRows: number
}

export interface CsvRowError {
  rowIndex: number
  raw: Record<string, unknown>
  issues: ZodIssue[]
}

export async function parseCsvWithSchema<T>(
  file: File,
  schema: ZodSchema<T>
): Promise<CsvParseResult<T>> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim(),
      complete: (results) => {
        const rows: T[] = []
        const errors: CsvRowError[] = []

        results.data.forEach((raw, idx) => {
          const parsed = schema.safeParse(raw)
          if (parsed.success) {
            rows.push(parsed.data)
          } else {
            errors.push({
              rowIndex: idx + 2, // header is row 1
              raw,
              issues: parsed.error.issues,
            })
          }
        })

        resolve({ rows, errors, totalRows: results.data.length })
      },
      error: reject,
    })
  })
}

export function downloadCsvTemplate(filename: string, columns: string[]) {
  const blob = new Blob([columns.join(",") + "\n"], { type: "text/csv" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
