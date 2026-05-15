import axios from "axios"
import { env } from "@/shared/lib/env"
import { isMockMode as isGlobalMockMode } from "@/shared/lib/mockMode"

// ─── Types ─────────────────────────────────────────────────────────────────
export interface JbpmTask {
  "task-id": number
  "task-name": string
  "task-subject"?: string
  "task-description"?: string
  "task-status": string
  "task-priority"?: number
  "task-actual-owner"?: string
  "task-created-on"?: number
  "task-activation-time"?: number
  "task-proc-inst-id"?: number
  "task-proc-def-id"?: string
  "task-container-id"?: string
}

export interface JbpmTaskWithContent extends JbpmTask {
  content?: Record<string, unknown>
}

export interface JbpmTasksResponse {
  "task-summary": JbpmTask[]
}

// ─── Client config ─────────────────────────────────────────────────────────
function jbpmHeaders() {
  const auth = env.jbpm.basicAuth
  return {
    Authorization: auth ? `Basic ${auth}` : "",
    "Content-Type": "application/json",
    Accept: "application/json",
  }
}

function url(suffix: string): string {
  return `${env.jbpm.apiUrl}${suffix}`
}

// ─── Mock data (used when JBPM is not configured) ──────────────────────────
const MOCK_TASKS: JbpmTask[] = [
  {
    "task-id": 1001,
    "task-name": "Approve User Creation",
    "task-subject": "User: jdoe",
    "task-description": "Admin Checker review for new user creation",
    "task-status": "Reserved",
    "task-actual-owner": "admin-checker",
    "task-created-on": Date.now() - 3600_000,
    "task-proc-inst-id": 7001,
    "task-proc-def-id": env.jbpm.processId,
    "task-container-id": env.jbpm.containerId,
  },
  {
    "task-id": 1002,
    "task-name": "Approve User Creation",
    "task-subject": "User: aroy",
    "task-description": "Admin Checker review for new user creation",
    "task-status": "Reserved",
    "task-actual-owner": "admin-checker",
    "task-created-on": Date.now() - 7200_000,
    "task-proc-inst-id": 7002,
    "task-proc-def-id": env.jbpm.processId,
    "task-container-id": env.jbpm.containerId,
  },
  {
    "task-id": 1003,
    "task-name": "Approve User Creation",
    "task-subject": "User: ksmith",
    "task-description": "Admin Checker review for new user creation",
    "task-status": "InProgress",
    "task-actual-owner": "admin-checker",
    "task-created-on": Date.now() - 86_400_000,
    "task-proc-inst-id": 7003,
    "task-proc-def-id": env.jbpm.processId,
    "task-container-id": env.jbpm.containerId,
  },
]

const MOCK_CONTENT: Record<number, Record<string, unknown>> = {
  1001: { username: "jdoe", email: "jdoe@example.com", firstName: "John", lastName: "Doe", role: "ROLE_OPS_USER" },
  1002: { username: "aroy", email: "aroy@example.com", firstName: "Anna", lastName: "Roy", role: "ROLE_OPS_USER" },
  1003: { username: "ksmith", email: "ksmith@example.com", firstName: "Kevin", lastName: "Smith", role: "ROLE_AUDITOR" },
}

export function isMockMode(): boolean {
  return isGlobalMockMode() || !env.jbpm.apiUrl || !env.jbpm.basicAuth
}

// ─── API methods ───────────────────────────────────────────────────────────
export async function getAllTasks(): Promise<JbpmTask[]> {
  if (isMockMode()) return MOCK_TASKS
  const res = await axios.get<JbpmTasksResponse>(
    url("/queries/tasks/instances/pot-owners"),
    { headers: jbpmHeaders() }
  )
  return res.data["task-summary"] ?? []
}

export async function getTaskContent(taskId: number): Promise<Record<string, unknown>> {
  if (isMockMode()) return MOCK_CONTENT[taskId] ?? {}
  const res = await axios.get<Record<string, unknown>>(
    url(`/containers/${env.jbpm.containerId}/tasks/${taskId}/contents/input`),
    { headers: jbpmHeaders() }
  )
  return res.data
}

export async function startTask(taskId: number): Promise<void> {
  if (isMockMode()) return
  await axios.put(
    url(`/containers/${env.jbpm.containerId}/tasks/${taskId}/states/started`),
    {},
    { headers: jbpmHeaders() }
  )
}

export async function completeAdminTask(taskId: number, approved: boolean): Promise<void> {
  if (isMockMode()) return
  await axios.put(
    url(`/containers/${env.jbpm.containerId}/tasks/${taskId}/states/completed`),
    { approve: approved.toString() },
    { headers: jbpmHeaders() }
  )
}

export async function startProcess(variables: Record<string, unknown>): Promise<number | null> {
  if (isMockMode()) return Date.now()
  const res = await axios.post<number>(
    url(`/containers/${env.jbpm.containerId}/processes/${env.jbpm.processId}/instances`),
    { variables },
    { headers: jbpmHeaders() }
  )
  return res.data
}
