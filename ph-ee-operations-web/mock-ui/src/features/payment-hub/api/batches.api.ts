import { opsClient, bulkClient } from "@/shared/lib/http"
import { env } from "@/shared/lib/env"
import { useAuthStore } from "@/shared/lib/auth/store"
import { isMockMode } from "@/shared/lib/mockMode"
import {
  MOCK_BATCHES,
  buildBatchEnvelope,
  buildBatchDetail,
} from "@/shared/lib/fixtures"
import type { Batch, BatchDetails, BatchInstruction } from "@/entities/types"

export interface GetBatchesParams {
  page: number
  size: number
  sortOrder?: "ASC" | "DESC"
  orderBy?: string
}

export async function getBatches(params: GetBatchesParams): Promise<Batch> {
  if (isMockMode()) return buildBatchEnvelope()
  const res = await opsClient.get<Batch>("/batches", { params })
  return res.data
}

export interface GetBatchDetailParams {
  batchId: string
  command?: string
}

export async function getBatchDetail(params: GetBatchDetailParams): Promise<BatchDetails> {
  if (isMockMode()) return buildBatchDetail(params.batchId)
  const res = await opsClient.get<BatchDetails>(`/batches/${params.batchId}`, {
    params: params.command ? { command: params.command } : undefined,
  })
  return res.data
}

// ─── Sub-batch payment detail ──────────────────────────────────────────────
// Mirrors BatchApi.java: GET /batches/{batchId}/subBatches/{subBatchId}
// The endpoint returns a SubBatchSummary (server-side type). Until the live
// server is exercised we expose it loosely typed and let consumers narrow.
export interface GetSubBatchDetailParams {
  batchId: string
  subBatchId: string
  offset?: number
  limit?: number
  orderBy?: string
  sortBy?: "asc" | "desc"
}

export async function getSubBatchDetail(p: GetSubBatchDetailParams): Promise<unknown> {
  if (isMockMode()) {
    const detail = buildBatchDetail(p.batchId)
    const sub = detail.subBatchList.find((s) => s.subBatchId === p.subBatchId)
    if (!sub) throw new Error(`Sub-batch ${p.subBatchId} not found`)
    return { batchId: p.batchId, subBatchId: p.subBatchId, summary: sub }
  }
  const correlationId = useAuthStore.getState().tenant
  const res = await opsClient.get(`/batches/${p.batchId}/subBatches/${p.subBatchId}`, {
    params: {
      offset: p.offset ?? 0,
      limit: p.limit ?? 10,
      orderBy: p.orderBy ?? "instructionId",
      sortBy: p.sortBy ?? "asc",
    },
    headers: { "X-Correlation-ID": correlationId },
  })
  return res.data
}

// ─── Create batch (bulk connector) ─────────────────────────────────────────
export interface CreateBatchOptions {
  payload: BatchInstruction[]
  purpose: string
  programId?: string
  signature?: string
  correlationId?: string
}

function uuid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID()
  }
  return Date.now().toString(36) + Math.random().toString(36).slice(2)
}

export async function createBatch(opts: CreateBatchOptions) {
  const tenant = useAuthStore.getState().tenant
  const correlationId = opts.correlationId ?? uuid()

  if (isMockMode()) {
    const fakeBatchId = `BATCH-${new Date().getFullYear()}-${(MOCK_BATCHES.length + 1).toString().padStart(4, "0")}`
    MOCK_BATCHES.unshift({
      id: 1000 + MOCK_BATCHES.length,
      batchId: fakeBatchId,
      subBatchId: null,
      requestId: `REQ-${correlationId.slice(0, 8)}`,
      requestFile: `${opts.purpose.toLowerCase()}_${Date.now()}.csv`,
      totalTransactions: opts.payload.length,
      ongoing: opts.payload.length,
      failed: 0,
      completed: 0,
      totalAmount: opts.payload.reduce((s, i) => s + (i.amount || 0), 0),
      ongoingAmount: 0,
      failedAmount: 0,
      completedAmount: 0,
      result_file: "",
      resultGeneratedAt: "",
      note: opts.purpose,
      workflowKey: null,
      workflowInstanceKey: `wf-${correlationId.slice(0, 8)}`,
      startedAt: new Date().toISOString(),
      completedAt: null,
      paymentMode: opts.payload[0]?.paymentMode ?? "BANK_ACCOUNT",
      registeringInstitutionId: env.backend.registeringInstitutionId,
      payerFsp: opts.payload[0]?.debitParty?.[0]?.value ?? "GREENBANK",
      correlationId,
      approvedAmount: null,
      approvedCount: null,
    })
    return { batchId: fakeBatchId, correlationId, status: "ACCEPTED" }
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Purpose: opts.purpose,
    type: "raw",
    "X-CorrelationID": correlationId,
    "Platform-TenantId": tenant,
    "X-Registering-Institution-Id": env.backend.registeringInstitutionId,
    "X-Callback-URL": env.backend.voucherCallbackUrl,
  }
  if (opts.programId) headers["X-Program-Id"] = opts.programId
  if (opts.signature) headers["X-Signature"] = opts.signature

  const res = await bulkClient.post("/batchtransactions", opts.payload, { headers })
  return res.data
}
