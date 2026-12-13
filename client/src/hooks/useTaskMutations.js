import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from './useAuth.js'
import {
  createList as createListRequest,
  createTask as createTaskRequest,
  deleteTask as deleteTaskRequest,
  fetchLists,
  updateTask as updateTaskRequest,
} from '../services/taskService.js'
import { queryKeys } from '../queries/queryKeys.js'

export function useTaskMutations() {
  const queryClient = useQueryClient()
  const { currentUser } = useAuth()
  const userId = currentUser?.id

  const refreshTaskData = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.tasks(userId) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.summaries(userId) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.lists(userId) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.reminders(userId) }),
    ])

  const createTask = useMutation({
    mutationFn: createTaskRequest,
    onSuccess: refreshTaskData,
  })

  const updateTask = useMutation({
    mutationFn: updateTaskRequest,
    onSuccess: async (task) => {
      await Promise.all([
        refreshTaskData(),
        queryClient.invalidateQueries({
          queryKey: queryKeys.task(userId, task.id),
        }),
      ])
    },
  })

  const deleteTask = useMutation({
    mutationFn: deleteTaskRequest,
    onSuccess: refreshTaskData,
  })

  const createList = useMutation({
    mutationFn: async (name) => {
      try {
        return await createListRequest(name)
      } catch (error) {
        if (error.response?.status !== 409) throw error

        const lists = await fetchLists()
        const existingList = lists.find(
          (list) => list.name.toLowerCase() === name.trim().toLowerCase(),
        )
        if (!existingList) throw error
        return existingList
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.lists(userId),
      })
    },
  })

  return { createTask, updateTask, deleteTask, createList }
}
