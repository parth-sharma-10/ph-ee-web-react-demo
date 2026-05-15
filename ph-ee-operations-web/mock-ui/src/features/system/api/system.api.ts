import { opsClient } from "@/shared/lib/http"
import { isMockMode } from "@/shared/lib/mockMode"
import { MOCK_AUDITS } from "@/shared/lib/fixtures"
import type { AuditTrail } from "@/entities/types"

export interface AuditFilters {
  actionName?: string
  entityName?: string
  resourceId?: string
  makerId?: string
  makerDateTimeFrom?: string
  makerDateTimeTo?: string
  checkerId?: string
  checkerDateTimeFrom?: string
  checkerDateTimeTo?: string
  processingResult?: string
}

export interface GetAuditsParams extends AuditFilters {
  offset: number
  limit: number
  sortOrder?: "ASC" | "DESC"
  orderBy?: string
}

interface AuditPage {
  pageItems: AuditTrail[]
  totalFilteredRecords: number
}

export async function getAuditTrails(params: GetAuditsParams): Promise<AuditPage> {
  if (isMockMode()) {
    const start = params.offset ?? 0
    const end = start + (params.limit ?? MOCK_AUDITS.length)
    return {
      pageItems: MOCK_AUDITS.slice(start, end),
      totalFilteredRecords: MOCK_AUDITS.length,
    }
  }
  const res = await opsClient.get<AuditPage>("/audits", {
    params: { ...params, paged: true },
  })
  return res.data
}

export async function getAuditTrail(id: number | string): Promise<AuditTrail> {
  if (isMockMode()) {
    return (
      MOCK_AUDITS.find((a) => String(a.id) === String(id)) ?? MOCK_AUDITS[0]
    )
  }
  const res = await opsClient.get<AuditTrail>(`/audits/${id}`)
  return res.data
}

export async function getAuditSearchTemplate() {
  if (isMockMode()) {
    return {
      actionNames: ["CREATE", "APPROVE", "REJECT", "UPDATE", "DELETE"],
      entityNames: ["USER", "BATCH", "BENEFICIARY", "VOUCHER"],
      processingResults: ["PROCESSED", "AWAITING_APPROVAL", "REJECTED"],
    }
  }
  const res = await opsClient.get("/audits/searchtemplate")
  return res.data
}
