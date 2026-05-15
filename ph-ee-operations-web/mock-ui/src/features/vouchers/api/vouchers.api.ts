import { vouchersClient } from "@/shared/lib/http"
import { env } from "@/shared/lib/env"
import { isMockMode } from "@/shared/lib/mockMode"
import { buildVoucherPage, MOCK_VOUCHERS } from "@/shared/lib/fixtures"
import type { PageResponse, Voucher, VoucherInstruction } from "@/entities/types"

export interface GetVouchersParams {
  page: number
  size: number
}

export async function getVouchers(
  params: GetVouchersParams
): Promise<PageResponse<Voucher>> {
  if (isMockMode()) return buildVoucherPage(params.page, params.size)
  const res = await vouchersClient.get<PageResponse<Voucher>>("/vouchers", { params })
  return res.data
}

export interface CreateVouchersOptions {
  payload: VoucherInstruction[]
  callbackUrl?: string
}

export async function createVouchers(opts: CreateVouchersOptions) {
  if (isMockMode()) {
    opts.payload.forEach((vi) => {
      MOCK_VOUCHERS.unshift({
        serialNumber: vi.instructionID,
        createdDate: new Date().toISOString(),
        registeringInstitutionId: env.backend.registeringInstitutionId,
        status: "ACTIVE",
      })
    })
    return { status: "ACCEPTED", count: opts.payload.length }
  }
  const callbackUrl = opts.callbackUrl ?? env.backend.voucherCallbackUrl
  const res = await vouchersClient.post("/vouchers", opts.payload, {
    headers: { "x-callbackurl": callbackUrl },
  })
  return res.data
}
