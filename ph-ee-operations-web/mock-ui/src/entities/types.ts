// ─── Pagination shared types ───────────────────────────────────────────────
export interface Pageable {
  sort: Sort
  offset: number
  pageNumber: number
  pageSize: number
  paged: boolean
  unpaged: boolean
}

export interface Sort {
  empty: boolean
  sorted: boolean
  unsorted: boolean
}

export interface PageResponse<T> {
  content: T[]
  pageable: Pageable
  totalPages: number
  totalElements: number
  last: boolean
  size: number
  number: number
  sort: Sort
  numberOfElements: number
  first: boolean
  empty: boolean
}

// ─── Batch entity ──────────────────────────────────────────────────────────
export interface BatchData {
  id: number
  batchId: string
  subBatchId: string | null
  requestId: string
  requestFile: string
  totalTransactions: number
  ongoing: number
  failed: number
  completed: number
  totalAmount: number | null
  ongoingAmount: number | null
  failedAmount: number | null
  completedAmount: number | null
  result_file: string
  resultGeneratedAt: string
  note: string
  workflowKey: string | null
  workflowInstanceKey: string
  startedAt: string
  completedAt: string | null
  paymentMode: string | null
  registeringInstitutionId: string
  payerFsp: string | null
  correlationId: string
  approvedAmount: string | null
  approvedCount: string | null
}

export interface Batch {
  totalBatches: number
  totalTransactions: number
  totalAmount: number
  totalApprovedCount: number
  totalApprovedAmount: number
  totalSubBatchesCreated: number
  data: BatchData[]
}

export interface BatchInstruction {
  requestId: string
  creditParty: BatchParty[]
  debitParty?: BatchParty[] | null
  paymentMode: string
  currency: string
  amount: number
  subType?: string | null
  descriptionText: string | null
}

export interface BatchParty {
  key: string
  value: string
}

export interface SubBatchList {
  subBatchId: string
  batchId: string | null
  total: number
  totalAmount: number
  payeeFspSet: string[]
  approvedAmount: number | null
  approvedTransactionCount: number | null
  totalInstructionCount: number | null
  payerFsp: string | null
  status: string | null
}

export interface BatchDetails {
  batchId: string
  payerFsp: string
  reportGeneratedAt: string
  subBatchList: SubBatchList[]
  totalInstruction: number
  totalBatchAmount: number
  clientCorrelationId: string
}

// ─── Transfer entity ───────────────────────────────────────────────────────
export interface Transfer {
  id: number
  workflowInstanceKey: number
  transactionId: string
  startedAt: number
  completedAt: number
  status: string
  statusDetail: string
  payeeDfspId: string
  payeePartyId: string
  payeePartyIdType: string
  payeeFee: number
  payeeFeeCurrency: string
  payeeQuoteCode: string
  payerDfspId: string
  payerPartyId: string
  payerPartyIdType: string
  payerFee: number
  payerFeeCurrency: string
  payerQuoteCode: string
  amount: number
  currency: string
  direction: string
  errorInformation: string
  batchId: string
  clientCorrelationId: string
}

// ─── Voucher entity ────────────────────────────────────────────────────────
export interface Voucher {
  serialNumber: string
  createdDate: string
  registeringInstitutionId: string
  status: string
}

export interface VoucherInstruction {
  instructionID: string
  groupCode: string
  currency: string
  amount: number
  expiry?: string | null
  payeeFunctionalID: string
  narration?: string | null
}

// ─── Account / Beneficiary entity ──────────────────────────────────────────
export interface Account {
  registeringInstitutionId: string
  payeeIdentity: string
  paymentModality: string
  financialAddress: string
  bankingInstitutionCode: string
}

// ─── User entity ───────────────────────────────────────────────────────────
export interface KeycloakUser {
  id: string
  username: string
  enabled: boolean
  emailVerified?: boolean
  firstName?: string
  lastName?: string
  email?: string
  attributes?: Record<string, string[]>
  createdTimestamp?: number
}

export interface KeycloakRole {
  id: string
  name: string
  description?: string
  composite?: boolean
  clientRole?: boolean
  containerId?: string
}

// ─── Audit ─────────────────────────────────────────────────────────────────
export interface AuditTrail {
  id: number
  actionName: string
  entityName: string
  resourceId: string
  maker: string
  madeOnDate: string
  checker: string | null
  checkedOnDate: string | null
  processingResult: string
  commandAsJson: string
}

// ─── G2P Config ────────────────────────────────────────────────────────────
export interface GovernmentEntity {
  id: string | number
  name: string
}

export interface PayerDfsp {
  id: string | number
  name: string
}

export interface Program {
  id: string | number
  name: string
}

export interface G2pPaymentConfig {
  id: string | number
  programId: string | number
  governmentEntityId: string | number
  payerDfspId: string | number
  paymentModality?: string
  budgetAccount?: string
}

// ─── Auth introspect response ──────────────────────────────────────────────
export interface IntrospectResponse {
  exp: number
  iat: number
  jti: string
  iss: string
  sub: string
  typ: string
  preferred_username: string
  email?: string
  given_name?: string
  family_name?: string
  realm_access?: { roles: string[] }
  resource_access?: Record<string, { roles: string[] }>
  active: boolean
}

// ─── Service Health (Spring Boot actuator) ─────────────────────────────────
export type HealthStatus = "UP" | "DOWN" | "OUT_OF_SERVICE" | "UNKNOWN"

export interface HealthComponent {
  status: HealthStatus
  details?: Record<string, unknown>
  components?: Record<string, HealthComponent>
}

export interface HealthResponse {
  status: HealthStatus
  components?: Record<string, HealthComponent>
  groups?: string[]
}

export interface ServiceProbeResult {
  serviceId: string
  status: HealthStatus
  latencyMs: number
  error?: string
  body?: HealthResponse
  checkedAt: number
}

// ─── Camunda Operate (workflow visibility) ────────────────────────────────
export type WorkflowState = "ACTIVE" | "COMPLETED" | "CANCELED"
export type FlowNodeState = "ACTIVE" | "COMPLETED" | "TERMINATED"
export type IncidentState = "ACTIVE" | "RESOLVED" | "MIGRATED"

export interface OperateSearchResult<T> {
  items: T[]
  total: number
  sortValues?: unknown[]
}

export interface ProcessInstance {
  key: number
  processVersion: number
  bpmnProcessId: string
  parentKey?: number | null
  parentFlowNodeInstanceKey?: number | null
  startDate: string
  endDate?: string | null
  state: WorkflowState
  processDefinitionKey: number
  tenantId?: string
  incident?: boolean
}

export interface FlowNodeInstance {
  key: number
  processInstanceKey: number
  processDefinitionKey: number
  type: string
  flowNodeId: string
  flowNodeName?: string
  startDate: string
  endDate?: string | null
  incident: boolean
  state: FlowNodeState
  tenantId?: string
}

export interface WorkflowVariable {
  key: number
  processInstanceKey: number
  scopeKey: number
  name: string
  value: string
  truncated: boolean
  tenantId?: string
}

export interface WorkflowIncident {
  key: number
  processInstanceKey: number
  processDefinitionKey: number
  type: string
  message: string
  state: IncidentState
  flowNodeId: string
  flowNodeInstanceKey: number
  creationTime: string
  jobKey?: number | null
  tenantId?: string
}
