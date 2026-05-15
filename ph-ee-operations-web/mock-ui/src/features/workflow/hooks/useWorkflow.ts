import { useQuery } from "@tanstack/react-query"
import {
  getProcessInstance,
  listFlowNodes,
  listIncidents,
  listProcessInstances,
  listVariables,
  type ListInstancesParams,
} from "@/features/workflow/api/workflow.api"

const REFETCH_INTERVAL = 5_000

export function useProcessInstances(params: ListInstancesParams) {
  return useQuery({
    queryKey: ["workflow", "instances", params],
    queryFn: () => listProcessInstances(params),
    refetchInterval: REFETCH_INTERVAL,
    staleTime: 0,
  })
}

export function useProcessInstance(key: number | string | null | undefined) {
  return useQuery({
    queryKey: ["workflow", "instance", key],
    queryFn: () => getProcessInstance(key as number),
    enabled: key != null,
    refetchInterval: REFETCH_INTERVAL,
  })
}

export function useFlowNodes(processInstanceKey: number | string | null | undefined) {
  return useQuery({
    queryKey: ["workflow", "flownodes", processInstanceKey],
    queryFn: () => listFlowNodes(processInstanceKey as number),
    enabled: processInstanceKey != null,
    refetchInterval: REFETCH_INTERVAL,
  })
}

export function useVariables(processInstanceKey: number | string | null | undefined) {
  return useQuery({
    queryKey: ["workflow", "variables", processInstanceKey],
    queryFn: () => listVariables(processInstanceKey as number),
    enabled: processInstanceKey != null,
    refetchInterval: REFETCH_INTERVAL,
  })
}

export function useIncidents(processInstanceKey?: number | string | null) {
  return useQuery({
    queryKey: ["workflow", "incidents", processInstanceKey ?? "all"],
    queryFn: () => listIncidents(processInstanceKey ?? undefined),
    refetchInterval: REFETCH_INTERVAL,
  })
}
