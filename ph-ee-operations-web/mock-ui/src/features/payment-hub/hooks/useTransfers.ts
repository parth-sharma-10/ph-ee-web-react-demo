import { useQuery } from "@tanstack/react-query"
import { useAuthStore } from "@/shared/lib/auth/store"
import {
  getTransfers,
  getSubBatchDetail,
  type GetTransfersParams,
  type GetSubBatchParams,
} from "@/features/payment-hub/api/transfers.api"

export function useTransfers(params: GetTransfersParams) {
  const tenant = useAuthStore((s) => s.tenant)
  return useQuery({
    queryKey: ["transfers", tenant, params],
    queryFn: () => getTransfers(params),
  })
}

export function useSubBatch(params: GetSubBatchParams | undefined) {
  const tenant = useAuthStore((s) => s.tenant)
  return useQuery({
    queryKey: ["subBatch", tenant, params],
    queryFn: () => getSubBatchDetail(params!),
    enabled: !!params?.batchId && !!params?.subBatchId,
  })
}
