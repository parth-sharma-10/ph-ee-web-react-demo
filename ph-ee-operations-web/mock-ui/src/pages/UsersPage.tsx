import { useState } from "react"
import { UserPlus, RefreshCw, Search, AlertCircle, Trash2 } from "lucide-react"
import { type ColumnDef } from "@tanstack/react-table"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import {
  useUsers,
  useCreateUser,
  useDeleteUser,
} from "@/features/users/hooks/useUsers"
import { useHasAnyRole, RoleGate } from "@/features/auth/RoleGate"
import { ADMIN_ROLES, MAKER_ROLES } from "@/features/auth/roles"
import { DataTable } from "@/shared/ui/DataTable"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { env } from "@/shared/lib/env"
import type { KeycloakUser } from "@/entities/types"

const createUserSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters"),
  email: z.email("Invalid email"),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
})

type CreateUserInput = z.infer<typeof createUserSchema>

function fmtDate(ms?: number) {
  if (!ms) return "—"
  return new Date(ms).toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" })
}

export function UsersPage() {
  const [search, setSearch]         = useState("")
  const [showCreate, setShowCreate] = useState(false)
  const isAdmin = useHasAnyRole(ADMIN_ROLES)

  const usersQuery = useUsers()
  const deleteUser = useDeleteUser()

  const rows = usersQuery.data ?? []
  const filtered = rows.filter((u) => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      u.username.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.firstName?.toLowerCase().includes(q) ||
      u.lastName?.toLowerCase().includes(q)
    )
  })

  const columns: ColumnDef<KeycloakUser>[] = [
    {
      id: "username",
      header: "Username",
      cell: ({ row }) => (
        <span className="font-mono text-[12px] font-semibold text-blue-600">{row.original.username}</span>
      ),
    },
    {
      id: "name",
      header: "Name",
      cell: ({ row }) => (
        <span className="text-[12px] text-slate-700">
          {[row.original.firstName, row.original.lastName].filter(Boolean).join(" ") || "—"}
        </span>
      ),
    },
    {
      id: "email",
      header: "Email",
      cell: ({ row }) => <span className="text-[12px] text-slate-600">{row.original.email ?? "—"}</span>,
    },
    {
      id: "enabled",
      header: "Status",
      cell: ({ row }) => (
        <span className={
          row.original.enabled
            ? "rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 text-[11px] font-medium"
            : "rounded-md bg-slate-100 text-slate-500 border border-slate-200 px-2 py-0.5 text-[11px] font-medium"
        }>
          {row.original.enabled ? "Active" : "Disabled"}
        </span>
      ),
    },
    {
      id: "createdAt",
      header: "Created",
      cell: ({ row }) => <span className="text-[12px] text-slate-500">{fmtDate(row.original.createdTimestamp)}</span>,
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <RoleGate anyOf={MAKER_ROLES}>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-[11px] text-red-500 hover:bg-red-50 hover:text-red-700"
            onClick={(e) => {
              e.stopPropagation()
              if (confirm(`Delete user "${row.original.username}"?`)) {
                deleteUser.mutate(row.original.id)
              }
            }}
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </RoleGate>
      ),
    },
  ]

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
        <div>
          <h1 className="text-[18px] font-semibold text-slate-800">User Management</h1>
          <p className="mt-0.5 text-[12px] text-slate-400">Realm: {env.oauth.realm}</p>
        </div>
        {isAdmin && (
          <Button
            size="sm"
            className="h-8 bg-blue-600 hover:bg-blue-700 text-white text-xs"
            onClick={() => setShowCreate(true)}
          >
            <UserPlus className="mr-1.5 h-3.5 w-3.5" />
            Create User
          </Button>
        )}
      </div>

      <div className="flex items-center gap-3 border-b border-slate-200 bg-white px-6 py-3">
        <div className="relative flex-1 max-w-[320px]">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by username, email, name..."
            className="h-8 pl-8 text-xs border-slate-300"
          />
        </div>
        <Button variant="ghost" size="sm" className="h-8 px-2 text-slate-400 hover:text-slate-600" onClick={() => usersQuery.refetch()}>
          <RefreshCw className="h-3.5 w-3.5" />
        </Button>
      </div>

      <div className="flex-1 overflow-auto">
        {usersQuery.isError ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <AlertCircle className="h-5 w-5 text-red-500 mb-2" />
            <p className="text-sm font-semibold text-slate-700">Failed to load users</p>
            <p className="mt-1 text-[11px] text-slate-400">{(usersQuery.error as Error)?.message}</p>
            {!env.oauth.enabled && (
              <p className="mt-2 text-[11px] text-slate-400">OAuth is disabled — enable it in .env.local</p>
            )}
          </div>
        ) : (
          <DataTable<KeycloakUser>
            data={filtered}
            columns={columns}
            loading={usersQuery.isLoading}
            virtualize={filtered.length > 50}
            emptyMessage="No users found in this realm."
          />
        )}
      </div>

      <div className="border-t border-slate-100 px-6 py-2 text-[11px] text-slate-400">
        Showing {filtered.length} of {rows.length} users
      </div>

      {showCreate && <CreateUserModal onClose={() => setShowCreate(false)} />}
    </div>
  )
}

function CreateUserModal({ onClose }: { onClose: () => void }) {
  const createUser = useCreateUser()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateUserInput>({ resolver: zodResolver(createUserSchema) })

  const onSubmit = (data: CreateUserInput) => {
    createUser.mutate(
      {
        username: data.username,
        email: data.email,
        firstName: data.firstName,
        lastName: data.lastName,
        enabled: true,
      },
      { onSuccess: () => onClose() }
    )
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-[15px]">Create User</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 px-6 pb-4">
          <Field label="Username" error={errors.username?.message}>
            <Input {...register("username")} className="h-9 text-xs" placeholder="jdoe" />
          </Field>
          <Field label="Email" error={errors.email?.message}>
            <Input {...register("email")} className="h-9 text-xs" placeholder="jdoe@example.com" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="First Name" error={errors.firstName?.message}>
              <Input {...register("firstName")} className="h-9 text-xs" />
            </Field>
            <Field label="Last Name" error={errors.lastName?.message}>
              <Input {...register("lastName")} className="h-9 text-xs" />
            </Field>
          </div>

          {createUser.isError && (
            <p className="text-[11px] text-red-600">{(createUser.error as Error)?.message ?? "Failed to create user"}</p>
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" className="h-8 text-xs" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              className="h-8 bg-blue-600 hover:bg-blue-700 text-white text-xs"
              disabled={createUser.isPending}
            >
              {createUser.isPending ? "Creating…" : "Create User"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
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
