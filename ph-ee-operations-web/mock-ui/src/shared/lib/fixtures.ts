/**
 * Seeded mock fixtures used in demo / mock mode.
 *
 * Centralised so every feature uses consistent values (same batchId appears
 * in batches, sub-batches, transfers and audits). Mutated via the helpers at
 * the bottom so create-flows in demo mode persist across the session.
 */
import type {
  Account,
  AuditTrail,
  Batch,
  BatchData,
  BatchDetails,
  KeycloakUser,
  PageResponse,
  SubBatchList,
  Transfer,
  Voucher,
} from "@/entities/types"

const ISO = (offsetMins: number) =>
  new Date(Date.now() - offsetMins * 60_000).toISOString()

// ─── Batches ───────────────────────────────────────────────────────────────
export const MOCK_BATCHES: BatchData[] = [
  {
    id: 1,
    batchId: "BATCH-2026-0001",
    subBatchId: null,
    requestId: "REQ-A001",
    requestFile: "social_welfare_jan_2026.csv",
    totalTransactions: 1240,
    ongoing: 0,
    failed: 12,
    completed: 1228,
    totalAmount: 2_480_000,
    ongoingAmount: 0,
    failedAmount: 24_000,
    completedAmount: 2_456_000,
    result_file: "result_BATCH-2026-0001.csv",
    resultGeneratedAt: ISO(60),
    note: "Cash Transfer Programme — January 2026",
    workflowKey: null,
    workflowInstanceKey: "wf-instance-001",
    startedAt: ISO(120),
    completedAt: ISO(60),
    paymentMode: "BANK_ACCOUNT",
    registeringInstitutionId: "MIN_SOCIAL_WELFARE",
    payerFsp: "GREENBANK",
    correlationId: "corr-001",
    approvedAmount: "2480000",
    approvedCount: "1240",
  },
  {
    id: 2,
    batchId: "BATCH-2026-0002",
    subBatchId: null,
    requestId: "REQ-A002",
    requestFile: "maternal_health_stipend_q1.csv",
    totalTransactions: 540,
    ongoing: 35,
    failed: 5,
    completed: 500,
    totalAmount: 810_000,
    ongoingAmount: 52_500,
    failedAmount: 7_500,
    completedAmount: 750_000,
    result_file: "",
    resultGeneratedAt: "",
    note: "Maternal Health Stipend",
    workflowKey: null,
    workflowInstanceKey: "wf-instance-002",
    startedAt: ISO(45),
    completedAt: null,
    paymentMode: "MOBILE_MONEY",
    registeringInstitutionId: "DEPT_HEALTH",
    payerFsp: "MOBILE_MONEY_CO",
    correlationId: "corr-002",
    approvedAmount: null,
    approvedCount: null,
  },
  {
    id: 3,
    batchId: "BATCH-2026-0003",
    subBatchId: null,
    requestId: "REQ-A003",
    requestFile: "scholarship_disbursement.csv",
    totalTransactions: 320,
    ongoing: 0,
    failed: 320,
    completed: 0,
    totalAmount: 480_000,
    ongoingAmount: 0,
    failedAmount: 480_000,
    completedAmount: 0,
    result_file: "result_BATCH-2026-0003.csv",
    resultGeneratedAt: ISO(180),
    note: "Validation failure — payee schema mismatch",
    workflowKey: null,
    workflowInstanceKey: "wf-instance-003",
    startedAt: ISO(240),
    completedAt: ISO(180),
    paymentMode: "BANK_ACCOUNT",
    registeringInstitutionId: "EDUCATION_BUREAU",
    payerFsp: "LIONBANK",
    correlationId: "corr-003",
    approvedAmount: null,
    approvedCount: null,
  },
  {
    id: 4,
    batchId: "BATCH-2026-0004",
    subBatchId: null,
    requestId: "REQ-A004",
    requestFile: "g2p_pilot_run.csv",
    totalTransactions: 50,
    ongoing: 50,
    failed: 0,
    completed: 0,
    totalAmount: 75_000,
    ongoingAmount: 75_000,
    failedAmount: 0,
    completedAmount: 0,
    result_file: "",
    resultGeneratedAt: "",
    note: "Pilot run",
    workflowKey: null,
    workflowInstanceKey: "wf-instance-004",
    startedAt: ISO(5),
    completedAt: null,
    paymentMode: "BANK_ACCOUNT",
    registeringInstitutionId: "MIN_SOCIAL_WELFARE",
    payerFsp: "GREENBANK",
    correlationId: "corr-004",
    approvedAmount: null,
    approvedCount: null,
  },
]

export function buildBatchEnvelope(): Batch {
  const totalTransactions = MOCK_BATCHES.reduce((s, b) => s + b.totalTransactions, 0)
  const totalAmount = MOCK_BATCHES.reduce((s, b) => s + (b.totalAmount ?? 0), 0)
  const totalApprovedCount = MOCK_BATCHES.reduce((s, b) => s + Number(b.approvedCount ?? 0), 0)
  const totalApprovedAmount = MOCK_BATCHES.reduce((s, b) => s + Number(b.approvedAmount ?? 0), 0)
  return {
    totalBatches: MOCK_BATCHES.length,
    totalTransactions,
    totalAmount,
    totalApprovedCount,
    totalApprovedAmount,
    totalSubBatchesCreated: 6,
    data: [...MOCK_BATCHES],
  }
}

// ─── Sub-batches ───────────────────────────────────────────────────────────
const MOCK_SUB_BATCHES_BY_BATCH: Record<string, SubBatchList[]> = {
  "BATCH-2026-0001": [
    {
      subBatchId: "SUBB-2026-0001-A",
      batchId: "BATCH-2026-0001",
      total: 600,
      totalAmount: 1_200_000,
      payeeFspSet: ["GREENBANK", "LIONBANK"],
      approvedAmount: 1_200_000,
      approvedTransactionCount: 600,
      totalInstructionCount: 600,
      payerFsp: "GREENBANK",
      status: "COMPLETED",
    },
    {
      subBatchId: "SUBB-2026-0001-B",
      batchId: "BATCH-2026-0001",
      total: 640,
      totalAmount: 1_280_000,
      payeeFspSet: ["MOBILE_MONEY_CO"],
      approvedAmount: 1_256_000,
      approvedTransactionCount: 628,
      totalInstructionCount: 640,
      payerFsp: "GREENBANK",
      status: "COMPLETED",
    },
  ],
  "BATCH-2026-0002": [
    {
      subBatchId: "SUBB-2026-0002-A",
      batchId: "BATCH-2026-0002",
      total: 540,
      totalAmount: 810_000,
      payeeFspSet: ["MOBILE_MONEY_CO"],
      approvedAmount: 750_000,
      approvedTransactionCount: 500,
      totalInstructionCount: 540,
      payerFsp: "MOBILE_MONEY_CO",
      status: "PROCESSING",
    },
  ],
  "BATCH-2026-0003": [
    {
      subBatchId: "SUBB-2026-0003-A",
      batchId: "BATCH-2026-0003",
      total: 320,
      totalAmount: 480_000,
      payeeFspSet: ["LIONBANK"],
      approvedAmount: 0,
      approvedTransactionCount: 0,
      totalInstructionCount: 320,
      payerFsp: "LIONBANK",
      status: "FAILED",
    },
  ],
}

export function buildBatchDetail(batchId: string): BatchDetails {
  const batch = MOCK_BATCHES.find((b) => b.batchId === batchId) ?? MOCK_BATCHES[0]
  const subBatches = MOCK_SUB_BATCHES_BY_BATCH[batchId] ?? []
  return {
    batchId: batch.batchId,
    payerFsp: batch.payerFsp ?? "GREENBANK",
    reportGeneratedAt: batch.resultGeneratedAt || ISO(30),
    subBatchList: subBatches,
    totalInstruction: batch.totalTransactions,
    totalBatchAmount: batch.totalAmount ?? 0,
    clientCorrelationId: batch.correlationId,
  }
}

// ─── Transfers ─────────────────────────────────────────────────────────────
export const MOCK_TRANSFERS: Transfer[] = Array.from({ length: 24 }, (_, i) => {
  const batch = MOCK_BATCHES[i % MOCK_BATCHES.length]
  const status = ["COMPLETED", "COMPLETED", "FAILED", "IN_PROGRESS"][i % 4]
  const startedAt = Date.now() - (i + 1) * 600_000
  return {
    id: 1000 + i,
    workflowInstanceKey: 200000 + i,
    transactionId: `TXN-${(1000 + i).toString().padStart(6, "0")}`,
    startedAt,
    completedAt: status === "IN_PROGRESS" ? 0 : startedAt + 30_000,
    status,
    statusDetail: status === "FAILED" ? "Insufficient funds" : "",
    payeeDfspId: ["GREENBANK", "LIONBANK", "MOBILE_MONEY_CO"][i % 3],
    payeePartyId: `+254712${(345670 + i).toString().padStart(6, "0")}`,
    payeePartyIdType: "MSISDN",
    payeeFee: 0,
    payeeFeeCurrency: "KES",
    payeeQuoteCode: `Q-PYE-${i}`,
    payerDfspId: batch.payerFsp ?? "GREENBANK",
    payerPartyId: batch.registeringInstitutionId,
    payerPartyIdType: "ACCOUNT",
    payerFee: 0,
    payerFeeCurrency: "KES",
    payerQuoteCode: `Q-PYR-${i}`,
    amount: 1500 + (i % 7) * 250,
    currency: "KES",
    direction: "DEBIT",
    errorInformation: status === "FAILED" ? "Account validation failed" : "",
    batchId: batch.batchId,
    clientCorrelationId: batch.correlationId,
  }
})

export function buildTransferPage(page: number, size: number): PageResponse<Transfer> {
  const start = page * size
  const slice = MOCK_TRANSFERS.slice(start, start + size)
  return wrapPage(slice, page, size, MOCK_TRANSFERS.length)
}

// ─── Vouchers ──────────────────────────────────────────────────────────────
export const MOCK_VOUCHERS: Voucher[] = Array.from({ length: 18 }, (_, i) => ({
  serialNumber: `VCH-${(20260000 + i).toString()}`,
  createdDate: ISO(i * 30),
  registeringInstitutionId: ["MIN_SOCIAL_WELFARE", "DEPT_HEALTH", "EDUCATION_BUREAU"][i % 3],
  status: ["ACTIVE", "REDEEMED", "EXPIRED", "ACTIVE"][i % 4],
}))

export function buildVoucherPage(page: number, size: number): PageResponse<Voucher> {
  const start = page * size
  const slice = MOCK_VOUCHERS.slice(start, start + size)
  return wrapPage(slice, page, size, MOCK_VOUCHERS.length)
}

// ─── Beneficiaries / Accounts ──────────────────────────────────────────────
export const MOCK_ACCOUNTS: Account[] = Array.from({ length: 26 }, (_, i) => ({
  registeringInstitutionId: ["MIN_SOCIAL_WELFARE", "DEPT_HEALTH", "EDUCATION_BUREAU"][i % 3],
  payeeIdentity: `BEN-KE-${(100 + i).toString().padStart(5, "0")}`,
  paymentModality: ["BANK_ACCOUNT", "MOBILE_MONEY", "VOUCHER", "WALLET"][i % 4],
  financialAddress:
    i % 4 === 1
      ? `+254712${(345670 + i).toString().padStart(6, "0")}`
      : `acct-${(900000 + i).toString().padStart(8, "0")}`,
  bankingInstitutionCode: ["GREENBANK", "LIONBANK", "MOBILE_MONEY_CO", "WALLET_INC"][i % 4],
}))

export function buildAccountPage(page: number, size: number): PageResponse<Account> {
  const start = page * size
  const slice = MOCK_ACCOUNTS.slice(start, start + size)
  return wrapPage(slice, page, size, MOCK_ACCOUNTS.length)
}

// ─── Keycloak users ────────────────────────────────────────────────────────
export const MOCK_USERS: KeycloakUser[] = [
  { id: "u-001", username: "gov.maker",   email: "maker@gov.example",   firstName: "Grace",   lastName: "Owino",   enabled: true,  createdTimestamp: Date.now() - 10 * 86_400_000 },
  { id: "u-002", username: "gov.checker", email: "checker@gov.example", firstName: "Dennis",  lastName: "Mwangi",  enabled: true,  createdTimestamp: Date.now() - 20 * 86_400_000 },
  { id: "u-003", username: "fsp.greenbank", email: "ops@greenbank.example", firstName: "Aisha", lastName: "Kamau", enabled: true, createdTimestamp: Date.now() - 5 * 86_400_000 },
  { id: "u-004", username: "ministry.welfare", email: "ops@welfare.gov", firstName: "Joseph", lastName: "Otieno", enabled: true, createdTimestamp: Date.now() - 15 * 86_400_000 },
  { id: "u-005", username: "auditor.read", email: "auditor@example", firstName: "Lina", lastName: "Wanjiru", enabled: false, createdTimestamp: Date.now() - 60 * 86_400_000 },
]

// ─── Audit trails ──────────────────────────────────────────────────────────
export const MOCK_AUDITS: AuditTrail[] = [
  {
    id: 1,
    actionName: "CREATE",
    entityName: "USER",
    resourceId: "u-006",
    maker: "gov.maker",
    madeOnDate: ISO(120),
    checker: "gov.checker",
    checkedOnDate: ISO(60),
    processingResult: "PROCESSED",
    commandAsJson: JSON.stringify({ username: "new.user", email: "new@example.com" }),
  },
  {
    id: 2,
    actionName: "APPROVE",
    entityName: "BATCH",
    resourceId: "BATCH-2026-0001",
    maker: "gov.maker",
    madeOnDate: ISO(75),
    checker: "gov.checker",
    checkedOnDate: ISO(70),
    processingResult: "PROCESSED",
    commandAsJson: JSON.stringify({ batchId: "BATCH-2026-0001" }),
  },
  {
    id: 3,
    actionName: "CREATE",
    entityName: "BENEFICIARY",
    resourceId: "BEN-KE-00120",
    maker: "ministry.welfare",
    madeOnDate: ISO(40),
    checker: null,
    checkedOnDate: null,
    processingResult: "AWAITING_APPROVAL",
    commandAsJson: JSON.stringify({ payeeIdentity: "BEN-KE-00120" }),
  },
  {
    id: 4,
    actionName: "REJECT",
    entityName: "USER",
    resourceId: "u-099",
    maker: "gov.maker",
    madeOnDate: ISO(300),
    checker: "gov.checker",
    checkedOnDate: ISO(290),
    processingResult: "REJECTED",
    commandAsJson: JSON.stringify({ reason: "Duplicate username" }),
  },
]

// ─── Helpers ───────────────────────────────────────────────────────────────
function wrapPage<T>(
  items: T[],
  page: number,
  size: number,
  totalElements: number
): PageResponse<T> {
  const totalPages = Math.max(1, Math.ceil(totalElements / size))
  return {
    content: items,
    pageable: {
      sort: { empty: true, sorted: false, unsorted: true },
      offset: page * size,
      pageNumber: page,
      pageSize: size,
      paged: true,
      unpaged: false,
    },
    totalPages,
    totalElements,
    last: page + 1 >= totalPages,
    size,
    number: page,
    sort: { empty: true, sorted: false, unsorted: true },
    numberOfElements: items.length,
    first: page === 0,
    empty: items.length === 0,
  }
}
