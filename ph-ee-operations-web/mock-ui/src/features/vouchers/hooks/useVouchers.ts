import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { useAuthStore } from "@/shared/lib/auth/store"
import {
  getVouchers,
  createVouchers,
  type GetVouchersParams,
  type CreateVouchersOptions,
} from "@/features/vouchers/api/vouchers.api"

export function useVouchers(params: GetVouchersParams) {
  const tenant = useAuthStore((s) => s.tenant)
  return useQuery({
    queryKey: ["vouchers", tenant, params],
    queryFn: () => getVouchers(params),
  })
}

export function useCreateVouchers() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (opts: CreateVouchersOptions) => createVouchers(opts),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vouchers"] }),
  })
}
