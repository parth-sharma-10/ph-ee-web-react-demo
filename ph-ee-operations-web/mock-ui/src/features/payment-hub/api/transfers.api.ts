import { opsClient } from "@/shared/lib/http"
import { isMockMode } from "@/shared/lib/mockMode"
import { buildTransferPage, buildBatchDetail } from "@/shared/lib/fixtures"
import type { PageResponse, Transfer } from "@/entities/types"

export interface GetTransfersParams {
  page: number
  size: number
  status?: string
  payeeDfsp?: string
  payerDfsp?: string
  startFrom?: string
  startTo?: string
}

export async function getTransfers(
  params: GetTransfersParams
): Promise<PageResponse<Transfer>> {
  if (isMockMode()) return buildTransferPage(params.page, params.size)
  const res = await opsClient.get<PageResponse<Transfer>>("/transfers", { params })
  return res.data
}

export interface GetSubBatchParams {
  batchId: string
  subBatchId: string
}

export async function getSubBatchDetail(params: GetSubBatchParams) {
  if (isMockMode()) {
    const detail = buildBatchDetail(params.batchId)
    return detail.subBatchList.find((sb) => sb.subBatchId === params.subBatchId) ?? null
  }
  const res = await opsClient.get(
    `/batches/${params.batchId}/subBatches/${params.subBatchId}`
  )
  return res.data
}
