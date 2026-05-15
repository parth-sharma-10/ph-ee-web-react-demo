import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  getAllTasks,
  getTaskContent,
  startTask,
  completeAdminTask,
} from "@/features/tasks/api/jbpm.api"

export function useTasks() {
  return useQuery({
    queryKey: ["jbpm-tasks"],
    queryFn: getAllTasks,
  })
}

export function useTaskContent(taskId: number | undefined) {
  return useQuery({
    queryKey: ["jbpm-tasks", taskId, "content"],
    queryFn: () => getTaskContent(taskId!),
    enabled: !!taskId,
  })
}

export function useApproveTask() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ taskId, approved }: { taskId: number; approved: boolean }) => {
      await startTask(taskId)
      await completeAdminTask(taskId, approved)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["jbpm-tasks"] }),
  })
}
