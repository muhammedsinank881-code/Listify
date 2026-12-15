import {
  useInfiniteQuery,
  useQuery,
} from '@tanstack/react-query'
import { useAuth } from './useAuth.js'
import {
  fetchLists,
  fetchTask,
  fetchTaskSummary,
  fetchTasks,
} from '../services/taskService.js'
import { queryKeys } from '../queries/queryKeys.js'

export function useTaskList({ date, listId, completed }) {
  const { currentUser } = useAuth()
  const userId = currentUser?.id
  const filters = {
    date: listId ? null : date,
    listId: listId || null,
    completed: completed ?? null,
  }

  const query = useInfiniteQuery({
    queryKey: queryKeys.taskList(userId, filters),
    queryFn: ({ pageParam }) => fetchTasks({ ...filters, cursor: pageParam }),
    initialPageParam: null,
    getNextPageParam: (lastPage) => lastPage.nextCursor || undefined,
    enabled: Boolean(userId && (listId || date)),
    staleTime: 30_000,
  })

  return {
    ...query,
    tasks: query.data?.pages.flatMap((page) => page.tasks) ?? [],
  }
}

export function useTask(taskId) {
  const { currentUser } = useAuth()
  const userId = currentUser?.id

  return useQuery({
    queryKey: queryKeys.task(userId, taskId),
    queryFn: () => fetchTask(taskId),
    enabled: Boolean(userId && taskId),
    staleTime: 60_000,
  })
}

export function useTaskLists() {
  const { currentUser } = useAuth()
  const userId = currentUser?.id

  return useQuery({
    queryKey: queryKeys.lists(userId),
    queryFn: fetchLists,
    enabled: Boolean(userId),
    staleTime: 60_000,
  })
}

export function useTaskSummary(date) {
  const { currentUser } = useAuth()
  const userId = currentUser?.id

  return useQuery({
    queryKey: queryKeys.summary(userId, date),
    queryFn: () => fetchTaskSummary(date),
    enabled: Boolean(userId && date),
    staleTime: 30_000,
  })
}
