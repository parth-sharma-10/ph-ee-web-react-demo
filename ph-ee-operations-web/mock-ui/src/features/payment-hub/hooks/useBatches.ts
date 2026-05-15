import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { useAuthStore } from "@/shared/lib/auth/store"
import {
  getBatches,
  getBatchDetail,
  createBatch,
  type GetBatchesParams,
  type CreateBatchOptions,
} from "@/features/payment-hub/api/batches.api"

export function useBatches(params: GetBatchesParams) {
  const tenant = useAuthStore((s) => s.tenant)
  return useQuery({
    queryKey: ["batches", tenant, params],
    queryFn: () => getBatches(params),
  })
}

export function useBatchDetail(batchId: string | undefined, command?: string) {
  const tenant = useAuthStore((s) => s.tenant)
  return useQuery({
    queryKey: ["batches", tenant, batchId, command],
    queryFn: () => getBatchDetail({ batchId: batchId!, command }),
    enabled: !!batchId,
  })
}

export function useCreateBatch() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (opts: CreateBatchOptions) => createBatch(opts),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["batches"] })
    },
  })
}
