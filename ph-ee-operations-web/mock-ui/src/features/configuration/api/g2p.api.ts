import { g2pClient } from "@/shared/lib/http"
import type { GovernmentEntity, PayerDfsp, Program, G2pPaymentConfig } from "@/entities/types"

export async function getG2pPayments() {
  const res = await g2pClient.get<G2pPaymentConfig[]>("/g2pPaymentConfig")
  return res.data
}

export async function getG2pPaymentById(id: string | number) {
  const res = await g2pClient.get<G2pPaymentConfig>(`/g2pPaymentConfig/${id}`)
  return res.data
}

export async function createG2pPayment(payload: Partial<G2pPaymentConfig>) {
  const res = await g2pClient.post<G2pPaymentConfig>("/g2pPaymentConfig", payload)
  return res.data
}

export async function updateG2pPayment(id: string | number, payload: Partial<G2pPaymentConfig>) {
  const res = await g2pClient.put<G2pPaymentConfig>(`/g2pPaymentConfig/${id}`, payload)
  return res.data
}

export async function deleteG2pPayment(id: string | number) {
  await g2pClient.delete(`/g2pPaymentConfig/${id}`)
}

export async function getGovernmentEntities() {
  const res = await g2pClient.get<GovernmentEntity[]>("/governmentEntity")
  return res.data
}

export async function getPrograms() {
  const res = await g2pClient.get<Program[]>("/program")
  return res.data
}

export async function getPayerDfsps() {
  const res = await g2pClient.get<PayerDfsp[]>("/dfsp")
  return res.data
}
