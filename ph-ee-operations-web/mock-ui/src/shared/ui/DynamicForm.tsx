// ────────────────────────────────────────────────────────────────────────────
// DynamicForm
//
// Reusable form factory that takes a Zod schema + a field list and renders a
// validated form. Intended to be the single form abstraction reused for
// batches, vouchers, beneficiaries, and users — replacing inline forms.
//
// Scope (per proposal): text / select / textarea / file + validation messages.
// Anything more exotic should be a one-off; do not extend this into a generic
// form engine.
// ────────────────────────────────────────────────────────────────────────────
import { useForm, type DefaultValues, type FieldValues, type Path, type SubmitHandler } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import type { ZodType } from "zod"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

export type DynamicFormField =
  | { name: string; label: string; type: "text" | "number" | "email" | "password"; placeholder?: string; required?: boolean }
  | { name: string; label: string; type: "textarea"; placeholder?: string; required?: boolean; rows?: number }
  | { name: string; label: string; type: "select"; options: { value: string; label: string }[]; required?: boolean }
  | { name: string; label: string; type: "file"; accept?: string; required?: boolean }

export interface DynamicFormProps<T extends FieldValues> {
  schema: ZodType<T>
  fields: DynamicFormField[]
  defaultValues?: DefaultValues<T>
  onSubmit: SubmitHandler<T>
  submitLabel?: string
  /** Optional secondary button (e.g. Cancel). */
  onCancel?: () => void
  cancelLabel?: string
  /** Disable submit while async work is in flight. */
  submitting?: boolean
  className?: string
}

export function DynamicForm<T extends FieldValues>({
  schema,
  fields,
  defaultValues,
  onSubmit,
  submitLabel = "Submit",
  onCancel,
  cancelLabel = "Cancel",
  submitting = false,
  className,
}: DynamicFormProps<T>) {
  const form = useForm<T>({
    // zodResolver typing across zod major versions is awkward; the runtime
    // contract is what matters here.
    resolver: zodResolver(schema as never) as never,
    defaultValues,
    mode: "onBlur",
  })

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = form

  return (
    <form onSubmit={handleSubmit(onSubmit)} className={cn("space-y-4", className)} noValidate>
      {fields.map((field) => {
        const error = (errors as Record<string, { message?: string } | undefined>)[field.name]
        const errorMsg = error?.message

        return (
          <div key={field.name} className="space-y-1.5">
            <label htmlFor={field.name} className="block text-[12px] font-medium text-slate-700">
              {field.label}
              {field.required && <span className="ml-0.5 text-red-500">*</span>}
            </label>

            {(field.type === "text" || field.type === "number" || field.type === "email" || field.type === "password") && (
              <Input
                id={field.name}
                type={field.type}
                placeholder={field.placeholder}
                className="h-9 text-[13px]"
                aria-invalid={!!errorMsg}
                {...register(field.name as Path<T>, {
                  valueAsNumber: field.type === "number",
                })}
              />
            )}

            {field.type === "textarea" && (
              <textarea
                id={field.name}
                rows={field.rows ?? 3}
                placeholder={field.placeholder}
                aria-invalid={!!errorMsg}
                className={cn(
                  "w-full rounded-md border border-input bg-background px-3 py-2 text-[13px]",
                  "ring-offset-background placeholder:text-muted-foreground",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                  "disabled:cursor-not-allowed disabled:opacity-50",
                )}
                {...register(field.name as Path<T>)}
              />
            )}

            {field.type === "select" && (
              <select
                id={field.name}
                aria-invalid={!!errorMsg}
                className={cn(
                  "h-9 w-full rounded-md border border-input bg-background px-3 text-[13px]",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                  "disabled:cursor-not-allowed disabled:opacity-50",
                )}
                {...register(field.name as Path<T>)}
              >
                <option value="">— select —</option>
                {field.options.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            )}

            {field.type === "file" && (
              <input
                id={field.name}
                type="file"
                accept={field.accept}
                aria-invalid={!!errorMsg}
                className="block w-full text-[12px] file:mr-3 file:rounded file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-[12px] file:font-medium file:text-slate-700 hover:file:bg-slate-200"
                {...register(field.name as Path<T>)}
              />
            )}

            {errorMsg && <p className="text-[11px] text-red-600">{errorMsg}</p>}
          </div>
        )
      })}

      <div className="flex items-center gap-2 pt-2">
        <Button type="submit" disabled={submitting}>
          {submitting ? "…" : submitLabel}
        </Button>
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={submitting}>
            {cancelLabel}
          </Button>
        )}
      </div>
    </form>
  )
}
