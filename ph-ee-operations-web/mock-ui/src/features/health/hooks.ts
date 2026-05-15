import { useQuery } from "@tanstack/react-query"
import { probeService } from "@/features/health/api"
import { buildServiceRegistry } from "@/features/health/services"
import type { ServiceProbeResult } from "@/entities/types"

const REFETCH_INTERVAL = 10_000

export function useServiceRegistry() {
  // Memoised once per page lifetime; derived from env so HMR picks up changes.
  return buildServiceRegistry()
}

export function useHealthProbes() {
  const services = useServiceRegistry()

  return useQuery<ServiceProbeResult[]>({
    queryKey: ["health", "probes", services.map((s) => s.id)],
    queryFn: async () => {
      const probes = services.map((s) => probeService(s.id, s.url))
      return Promise.all(probes)
    },
    refetchInterval: REFETCH_INTERVAL,
    staleTime: 0,
  })
}
