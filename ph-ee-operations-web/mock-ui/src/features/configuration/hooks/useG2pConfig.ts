import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  getG2pPayments,
  getG2pPaymentById,
  createG2pPayment,
  updateG2pPayment,
  deleteG2pPayment,
  getGovernmentEntities,
  getPrograms,
  getPayerDfsps,
} from "@/features/configuration/api/g2p.api"
import { env } from "@/shared/lib/env"
import { isMockMode } from "@/shared/lib/mockMode"
import type {
  G2pPaymentConfig,
  GovernmentEntity,
  PayerDfsp,
  Program,
} from "@/entities/types"

// ─── Mock data for prototype mode ──────────────────────────────────────────
const MOCK_GOV_ENTITIES: GovernmentEntity[] = [
  { id: 1, name: "Ministry of Social Welfare" },
  { id: 2, name: "Department of Health" },
  { id: 3, name: "Education Bureau" },
]

const MOCK_PROGRAMS: Program[] = [
  { id: 101, name: "Cash Transfer Programme" },
  { id: 102, name: "Maternal Health Stipend" },
  { id: 103, name: "Student Scholarship Fund" },
]

const MOCK_DFSPS: PayerDfsp[] = [
  { id: "fsp-001", name: "Greenbank" },
  { id: "fsp-002", name: "Lion Bank" },
  { id: "fsp-003", name: "Mobile Money Co." },
]

const MOCK_CONFIGS: G2pPaymentConfig[] = [
  {
    id: 1,
    programId: 101,
    governmentEntityId: 1,
    payerDfspId: "fsp-001",
    paymentModality: "BANK_ACCOUNT",
    budgetAccount: "ACC-1001",
  },
  {
    id: 2,
    programId: 102,
    governmentEntityId: 2,
    payerDfspId: "fsp-003",
    paymentModality: "MOBILE_MONEY",
    budgetAccount: "ACC-2002",
  },
]

let mockSeq = 100

export function isG2pMockMode(): boolean {
  return isMockMode() || !env.backend.g2pPaymentConfig
}

function safe<T>(real: () => Promise<T>, mock: T): Promise<T> {
  if (isG2pMockMode()) return Promise.resolve(mock)
  return real()
}

// ─── Hooks ─────────────────────────────────────────────────────────────────
export function useG2pPayments() {
  return useQuery({
    queryKey: ["g2p-payments"],
    queryFn: () => safe(getG2pPayments, MOCK_CONFIGS),
  })
}

export function useG2pPayment(id: string | number | undefined) {
  return useQuery({
    queryKey: ["g2p-payments", id],
    queryFn: () =>
      safe(
        () => getG2pPaymentById(id!),
        MOCK_CONFIGS.find((c) => String(c.id) === String(id))!
      ),
    enabled: id != null,
  })
}

export function useGovernmentEntities() {
  return useQuery({
    queryKey: ["gov-entities"],
    queryFn: () => safe(getGovernmentEntities, MOCK_GOV_ENTITIES),
  })
}

export function usePrograms() {
  return useQuery({
    queryKey: ["programs"],
    queryFn: () => safe(getPrograms, MOCK_PROGRAMS),
  })
}

export function usePayerDfsps() {
  return useQuery({
    queryKey: ["payer-dfsps"],
    queryFn: () => safe(getPayerDfsps, MOCK_DFSPS),
  })
}

export function useCreateG2pPayment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (payload: Partial<G2pPaymentConfig>) => {
      if (isG2pMockMode()) {
        const created: G2pPaymentConfig = {
          ...(payload as G2pPaymentConfig),
          id: ++mockSeq,
        }
        MOCK_CONFIGS.push(created)
        return created
      }
      return createG2pPayment(payload)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["g2p-payments"] }),
  })
}

export function useUpdateG2pPayment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, payload }: { id: string | number; payload: Partial<G2pPaymentConfig> }) => {
      if (isG2pMockMode()) {
        const idx = MOCK_CONFIGS.findIndex((c) => String(c.id) === String(id))
        if (idx >= 0) MOCK_CONFIGS[idx] = { ...MOCK_CONFIGS[idx], ...payload, id }
        return MOCK_CONFIGS[idx]
      }
      return updateG2pPayment(id, payload)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["g2p-payments"] }),
  })
}

export function useDeleteG2pPayment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string | number) => {
      if (isG2pMockMode()) {
        const idx = MOCK_CONFIGS.findIndex((c) => String(c.id) === String(id))
        if (idx >= 0) MOCK_CONFIGS.splice(idx, 1)
        return
      }
      await deleteG2pPayment(id)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["g2p-payments"] }),
  })
}
