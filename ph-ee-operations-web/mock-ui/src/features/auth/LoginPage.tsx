import { useState } from "react"
import { useNavigate, useLocation } from "react-router-dom"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Eye, EyeOff, AlertCircle } from "lucide-react"
import { passwordLogin } from "@/features/auth/api/keycloak.api"
import { useAuthStore } from "@/shared/lib/auth/store"
import { env } from "@/shared/lib/env"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"

const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
  tenant: z.string().min(1, "Tenant is required"),
  demoRole: z.string().optional(),
})

type LoginInput = z.infer<typeof loginSchema>

// Demo role presets — used when OAuth is disabled so a demo viewer can
// inspect role-driven UI changes without a Keycloak realm.
interface DemoRole {
  id: string
  label: string
  description: string
  username: string
  roles: string[]
}

const DEMO_ROLES: DemoRole[] = [
  {
    id: "gov-admin-maker",
    label: "GovStack — Admin Maker",
    description: "Approves user creation requests; sees user-management + admin tools",
    username: "gov.maker",
    roles: ["Admin Maker", "ROLE_ADMIN", "GOV_USER"],
  },
  {
    id: "gov-admin-checker",
    label: "GovStack — Admin Checker",
    description: "Reviews JBPM tasks; sees Approval Queue with approve/reject",
    username: "gov.checker",
    roles: ["Admin Checker", "ROLE_ADMIN", "GOV_USER"],
  },
  {
    id: "gov-user",
    label: "GovStack — Government Entity user",
    description: "Sees batches filtered on registeringInstitutionId; can drill into sub-batches",
    username: "ministry.welfare",
    roles: ["GOV_USER", "Normal User"],
  },
  {
    id: "dfsp-user",
    label: "DFSP — FSP user",
    description: "Sees batches filtered on payerFsp; columns show Payer DFSP instead of Government Entity",
    username: "fsp.greenbank",
    roles: ["DFSP_USER", "FSP_USER", "Normal User"],
  },
]

interface LocationState {
  from?: { pathname: string }
}

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const setTenant = useAuthStore((s) => s.setTenant)
  const setUser = useAuthStore((s) => s.setUser)
  const tenant = useAuthStore((s) => s.tenant)

  const [showPassword, setShowPassword] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
    watch,
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
      tenant,
      demoRole: DEMO_ROLES[0].id,
    },
  })

  const selectedTenant = watch("tenant")
  const selectedDemoRole = watch("demoRole")
  const from = (location.state as LocationState)?.from?.pathname ?? "/app/dashboard"

  const demoRolePreset = DEMO_ROLES.find((r) => r.id === selectedDemoRole) ?? DEMO_ROLES[0]

  const onSubmit = async (data: LoginInput) => {
    setSubmitError(null)
    const username = data.username.trim()
    const tenant = data.tenant.trim()
    setTenant(tenant)

    try {
      if (env.oauth.enabled) {
        await passwordLogin(username, data.password)
      } else {
        const preset = DEMO_ROLES.find((r) => r.id === data.demoRole) ?? DEMO_ROLES[0]
        setUser(
          {
            username: username || preset.username,
            preferred_username: username || preset.username,
          },
          preset.roles
        )
      }
      navigate(from, { replace: true })
    } catch (err) {
      const message = extractError(err)
      setSubmitError(message)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f0f4f8]">
      <div className="w-full max-w-[420px] px-4">
        <div className="overflow-hidden rounded-lg bg-white shadow-lg">
          {/* Header bar */}
          <div className="bg-[#1a3c5e] px-8 py-5 text-center">
            <div className="mb-2 flex items-center justify-center gap-2">
              <svg width="28" height="28" viewBox="0 0 28 28" fill="none" className="flex-shrink-0">
                <rect width="28" height="28" rx="4" fill="#2979b8" />
                <path d="M6 8h4l4 6 4-6h4v12h-3.5V13l-4.5 6.5-4.5-6.5V20H6V8z" fill="white" />
              </svg>
              <span className="text-[15px] font-bold text-white tracking-wide">
                Mifos Payment Hub EE
              </span>
            </div>
            <p className="text-[12px] text-blue-200">Operations Management System</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="px-8 py-7">
            <h2 className="mb-5 text-center text-[15px] font-semibold text-slate-700">
              Sign in to your account
            </h2>

            {submitError && (
              <div className="mb-4 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            <div className="space-y-4">
              {/* Demo role picker — visible only when OAuth is disabled */}
              {!env.oauth.enabled && (
                <Field label="Demo role" error={errors.demoRole?.message}>
                  <Select
                    value={selectedDemoRole}
                    onValueChange={(v) => {
                      setValue("demoRole", v, { shouldValidate: true })
                      const preset = DEMO_ROLES.find((r) => r.id === v)
                      if (preset && !watch("username")) {
                        setValue("username", preset.username)
                      }
                    }}
                  >
                    <SelectTrigger className="h-9 border-slate-300 bg-white text-sm text-slate-700">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DEMO_ROLES.map((r) => (
                        <SelectItem key={r.id} value={r.id} className="text-sm">
                          {r.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="mt-1 text-[11px] leading-snug text-slate-400">
                    {demoRolePreset.description}
                  </p>
                </Field>
              )}

              {/* Tenant */}
              <Field label="Tenant" error={errors.tenant?.message}>
                <Select
                  value={selectedTenant}
                  onValueChange={(v) => setValue("tenant", v, { shouldValidate: true })}
                >
                  <SelectTrigger className="h-9 border-slate-300 bg-white text-sm text-slate-700">
                    <SelectValue placeholder="Select tenant" />
                  </SelectTrigger>
                  <SelectContent>
                    {env.tenant.available.map((t) => (
                      <SelectItem key={t} value={t} className="text-sm">
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              {/* Username */}
              <Field label="Username" error={errors.username?.message}>
                <Input
                  {...register("username")}
                  className="h-9 border-slate-300 text-sm"
                  placeholder="Enter username"
                  autoComplete="username"
                />
              </Field>

              {/* Password */}
              <Field label="Password" error={errors.password?.message}>
                <div className="relative">
                  <Input
                    {...register("password")}
                    type={showPassword ? "text" : "password"}
                    className="h-9 border-slate-300 pr-9 text-sm"
                    placeholder="Enter password"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </Field>

              <Button
                type="submit"
                disabled={isSubmitting}
                className={cn(
                  "h-9 w-full bg-[#1a3c5e] text-sm font-semibold text-white hover:bg-[#15304d]",
                  "transition-colors"
                )}
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Signing in...
                  </span>
                ) : (
                  "Log In"
                )}
              </Button>

              <div className="text-center">
                <button
                  type="button"
                  className="text-[12px] text-blue-600 hover:text-blue-700 hover:underline"
                  onClick={() => {}}
                >
                  Forgot Password?
                </button>
              </div>

              {!env.oauth.enabled && (
                <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-center text-[11px] text-amber-700">
                  Demo mode — any username/password works. Pick a role above to switch views.
                </p>
              )}
            </div>
          </form>
        </div>

        <p className="mt-5 text-center text-[11px] text-slate-400">
          © 2025 Mifos Initiative · Payment Hub Enterprise Edition
        </p>
      </div>
    </div>
  )
}

function Field({
  label,
  error,
  children,
}: {
  label: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-1">
      <label className="text-[12px] font-semibold text-slate-600">{label}</label>
      {children}
      {error && <p className="text-[11px] text-red-600">{error}</p>}
    </div>
  )
}

function extractError(err: unknown): string {
  const e = err as {
    response?: { data?: { error_description?: string; error?: string }; status?: number }
    message?: string
  }
  if (e?.response?.data?.error_description) return e.response.data.error_description
  if (e?.response?.data?.error) return e.response.data.error
  if (e?.response?.status === 401) return "Invalid username or password"
  if (e?.response?.status === 400) return "Invalid request"
  return e?.message ?? "Login failed. Please try again."
}
