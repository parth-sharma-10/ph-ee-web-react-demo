import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { useAuthStore } from "@/shared/lib/auth/store"
import {
  getAccounts,
  createAccount,
  type GetAccountsParams,
  type CreateAccountPayload,
} from "@/features/account-mapper/api/accounts.api"

export function useAccounts(params: GetAccountsParams) {
  const tenant = useAuthStore((s) => s.tenant)
  return useQuery({
    queryKey: ["accounts", tenant, params],
    queryFn: () => getAccounts(params),
  })
}

export function useCreateAccount() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateAccountPayload) => createAccount(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["accounts"] }),
  })
}
