import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  updatePassword,
  getAllRoles,
  getUserRoles,
  assignRole,
  unassignRole,
} from "@/features/users/api/users.api"
import type { KeycloakUser, KeycloakRole } from "@/entities/types"

export function useUsers() {
  return useQuery({
    queryKey: ["users"],
    queryFn: getAllUsers,
  })
}

export function useUser(userId: string | undefined) {
  return useQuery({
    queryKey: ["users", userId],
    queryFn: () => getUserById(userId!),
    enabled: !!userId,
  })
}

export function useRoles() {
  return useQuery({
    queryKey: ["roles"],
    queryFn: getAllRoles,
  })
}

export function useUserRoles(userId: string | undefined) {
  return useQuery({
    queryKey: ["users", userId, "roles"],
    queryFn: () => getUserRoles(userId!),
    enabled: !!userId,
  })
}

export function useCreateUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (user: Partial<KeycloakUser>) => createUser(user),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["users"] }),
  })
}

export function useUpdateUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ userId, user }: { userId: string; user: Partial<KeycloakUser> }) =>
      updateUser(userId, user),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["users"] }),
  })
}

export function useDeleteUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (userId: string) => deleteUser(userId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["users"] }),
  })
}

export function useUpdatePassword() {
  return useMutation({
    mutationFn: ({ userId, password }: { userId: string; password: string }) =>
      updatePassword(userId, password),
  })
}

export function useAssignRole() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: KeycloakRole }) =>
      assignRole(userId, role),
    onSuccess: (_, vars) =>
      qc.invalidateQueries({ queryKey: ["users", vars.userId, "roles"] }),
  })
}

export function useUnassignRole() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: KeycloakRole }) =>
      unassignRole(userId, role),
    onSuccess: (_, vars) =>
      qc.invalidateQueries({ queryKey: ["users", vars.userId, "roles"] }),
  })
}
