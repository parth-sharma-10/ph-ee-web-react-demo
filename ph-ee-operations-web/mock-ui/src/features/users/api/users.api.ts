import axios from "axios"
import { buildKeycloakAdminUrl, env } from "@/shared/lib/env"
import { useAuthStore } from "@/shared/lib/auth/store"
import { isMockMode } from "@/shared/lib/mockMode"
import { MOCK_USERS } from "@/shared/lib/fixtures"
import type { KeycloakUser, KeycloakRole } from "@/entities/types"

// Dedicated admin client — uses the access token directly, no tenant header
function adminHeaders() {
  const token = useAuthStore.getState().accessToken
  return {
    Authorization: token ? `Bearer ${token}` : "",
    "Content-Type": "application/json",
  }
}

export async function getAllUsers(): Promise<KeycloakUser[]> {
  if (isMockMode()) return [...MOCK_USERS]
  const res = await axios.get<KeycloakUser[]>(buildKeycloakAdminUrl("/users"), {
    headers: adminHeaders(),
  })
  return res.data
}

export async function getUserById(userId: string): Promise<KeycloakUser> {
  if (isMockMode()) {
    return MOCK_USERS.find((u) => u.id === userId) ?? MOCK_USERS[0]
  }
  const res = await axios.get<KeycloakUser>(
    buildKeycloakAdminUrl(`/users/${userId}`),
    { headers: adminHeaders() }
  )
  return res.data
}

export async function getUserByUsername(username: string): Promise<KeycloakUser[]> {
  const res = await axios.get<KeycloakUser[]>(
    buildKeycloakAdminUrl(`/users?username=${encodeURIComponent(username)}`),
    { headers: adminHeaders() }
  )
  return res.data
}

export async function createUser(payload: Partial<KeycloakUser>): Promise<string | null> {
  if (isMockMode()) {
    const id = `u-${Date.now().toString(36)}`
    MOCK_USERS.unshift({
      id,
      username: payload.username ?? "new.user",
      enabled: payload.enabled ?? true,
      email: payload.email,
      firstName: payload.firstName,
      lastName: payload.lastName,
      createdTimestamp: Date.now(),
    })
    return id
  }
  const res = await axios.post(buildKeycloakAdminUrl("/users"), payload, {
    headers: adminHeaders(),
  })
  const location = res.headers?.location as string | undefined
  if (location) return location.split("/").pop() ?? null
  return null
}

export async function updateUser(userId: string, payload: Partial<KeycloakUser>) {
  if (isMockMode()) {
    const idx = MOCK_USERS.findIndex((u) => u.id === userId)
    if (idx >= 0) MOCK_USERS[idx] = { ...MOCK_USERS[idx], ...payload }
    return
  }
  await axios.put(buildKeycloakAdminUrl(`/users/${userId}`), payload, {
    headers: adminHeaders(),
  })
}

export async function deleteUser(userId: string) {
  if (isMockMode()) {
    const idx = MOCK_USERS.findIndex((u) => u.id === userId)
    if (idx >= 0) MOCK_USERS.splice(idx, 1)
    return
  }
  await axios.delete(buildKeycloakAdminUrl(`/users/${userId}`), {
    headers: adminHeaders(),
  })
}

export async function updatePassword(userId: string, password: string) {
  await axios.put(
    buildKeycloakAdminUrl(`/users/${userId}/reset-password`),
    { type: "password", value: password, temporary: false },
    { headers: adminHeaders() }
  )
}

export async function getAllRoles(): Promise<KeycloakRole[]> {
  if (!env.oauth.clientUUID) return []
  const res = await axios.get<KeycloakRole[]>(
    buildKeycloakAdminUrl(`/clients/${env.oauth.clientUUID}/roles`),
    { headers: adminHeaders() }
  )
  return res.data
}

export async function getUserRoles(userId: string): Promise<KeycloakRole[]> {
  if (!env.oauth.clientUUID) return []
  const res = await axios.get<KeycloakRole[]>(
    buildKeycloakAdminUrl(`/users/${userId}/role-mappings/clients/${env.oauth.clientUUID}`),
    { headers: adminHeaders() }
  )
  return res.data
}

export async function assignRole(userId: string, role: KeycloakRole) {
  await axios.post(
    buildKeycloakAdminUrl(`/users/${userId}/role-mappings/clients/${env.oauth.clientUUID}`),
    [role],
    { headers: adminHeaders() }
  )
}

export async function unassignRole(userId: string, role: KeycloakRole) {
  await axios.delete(
    buildKeycloakAdminUrl(`/users/${userId}/role-mappings/clients/${env.oauth.clientUUID}`),
    { headers: adminHeaders(), data: [role] }
  )
}
