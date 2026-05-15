import { accountClient } from "@/shared/lib/http"
import { env } from "@/shared/lib/env"
import { isMockMode } from "@/shared/lib/mockMode"
import { buildAccountPage, MOCK_ACCOUNTS } from "@/shared/lib/fixtures"
import type { PageResponse, Account } from "@/entities/types"

export interface GetAccountsParams {
  page: number
  pageSize: number
  sortOrder?: "ASC" | "DESC"
  orderBy?: string
}

export async function getAccounts(
  params: GetAccountsParams
): Promise<PageResponse<Account>> {
  if (isMockMode()) return buildAccountPage(params.page, params.pageSize)
  const res = await accountClient.get<PageResponse<Account>>("/beneficiaries", {
    params,
  })
  return res.data
}

export interface CreateAccountPayload {
  payeeIdentity: string
  paymentModality: string
  financialAddress: string
  bankingInstitutionCode: string
  registeringInstitutionId?: string
}

export async function createAccount(payload: CreateAccountPayload) {
  if (isMockMode()) {
    MOCK_ACCOUNTS.unshift({
      registeringInstitutionId: payload.registeringInstitutionId ?? env.backend.registeringInstitutionId,
      payeeIdentity: payload.payeeIdentity,
      paymentModality: payload.paymentModality,
      financialAddress: payload.financialAddress,
      bankingInstitutionCode: payload.bankingInstitutionCode,
    })
    return { status: "ACCEPTED" }
  }
  const res = await accountClient.post("/beneficiary", payload, {
    headers: { "X-CallbackURL": env.backend.voucherCallbackUrl },
  })
  return res.data
}
