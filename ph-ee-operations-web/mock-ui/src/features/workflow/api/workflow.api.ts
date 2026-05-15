import { operateClient } from "@/shared/lib/http"
import type {
  FlowNodeInstance,
  OperateSearchResult,
  ProcessInstance,
  WorkflowIncident,
  WorkflowState,
  WorkflowVariable,
} from "@/entities/types"

interface SearchBody {
  filter?: Record<string, unknown>
  sort?: { field: string; order: "ASC" | "DESC" }[]
  size?: number
  searchAfter?: unknown[]
}

export interface ListInstancesParams {
  state?: WorkflowState
  bpmnProcessId?: string
  size?: number
  searchAfter?: unknown[]
}

export async function listProcessInstances(
  params: ListInstancesParams = {}
): Promise<OperateSearchResult<ProcessInstance>> {
  const body: SearchBody = {
    size: params.size ?? 50,
    sort: [{ field: "startDate", order: "DESC" }],
    filter: {},
  }
  if (params.state) (body.filter as Record<string, unknown>).state = params.state
  if (params.bpmnProcessId) (body.filter as Record<string, unknown>).bpmnProcessId = params.bpmnProcessId
  if (params.searchAfter) body.searchAfter = params.searchAfter

  const res = await operateClient.post<OperateSearchResult<ProcessInstance>>(
    "/v1/process-instances/search",
    body
  )
  return res.data
}

export async function getProcessInstance(key: number | string): Promise<ProcessInstance> {
  const res = await operateClient.get<ProcessInstance>(`/v1/process-instances/${key}`)
  return res.data
}

export async function listFlowNodes(
  processInstanceKey: number | string
): Promise<OperateSearchResult<FlowNodeInstance>> {
  const res = await operateClient.post<OperateSearchResult<FlowNodeInstance>>(
    "/v1/flownode-instances/search",
    {
      filter: { processInstanceKey: Number(processInstanceKey) },
      sort: [{ field: "startDate", order: "ASC" }],
      size: 200,
    }
  )
  return res.data
}

export async function listVariables(
  processInstanceKey: number | string
): Promise<OperateSearchResult<WorkflowVariable>> {
  const res = await operateClient.post<OperateSearchResult<WorkflowVariable>>(
    "/v1/variables/search",
    {
      filter: { processInstanceKey: Number(processInstanceKey) },
      size: 200,
    }
  )
  return res.data
}

export async function listIncidents(
  processInstanceKey?: number | string
): Promise<OperateSearchResult<WorkflowIncident>> {
  const body: SearchBody = { size: 50, sort: [{ field: "creationTime", order: "DESC" }] }
  if (processInstanceKey) body.filter = { processInstanceKey: Number(processInstanceKey) }
  const res = await operateClient.post<OperateSearchResult<WorkflowIncident>>(
    "/v1/incidents/search",
    body
  )
  return res.data
}
