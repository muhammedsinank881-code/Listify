import api from './api.js'

export async function fetchTasks({ date, listId, completed, cursor }) {
  const { data } = await api.get('/tasks', {
    params: {
      ...(listId ? { listId } : { date }),
      ...(completed !== undefined ? { completed } : {}),
      ...(cursor ? { cursor } : {}),
    },
  })
  return data
}

export async function fetchTask(taskId) {
  const { data } = await api.get(`/tasks/${taskId}`)
  return data.task
}

export async function fetchTaskSummary(date) {
  const { data } = await api.get('/tasks/summary', { params: { date } })
  return data
}

export async function fetchUpcomingReminders() {
  const from = new Date()
  const to = new Date(from.getTime() + 7 * 24 * 60 * 60 * 1000)
  const { data } = await api.get('/tasks/reminders', {
    params: { from: from.toISOString(), to: to.toISOString() },
  })
  return data.reminders
}

export async function fetchLists() {
  const { data } = await api.get('/lists')
  return data.lists
}

export async function createTask(task) {
  const { data } = await api.post('/tasks', task)
  return data.task
}

export async function updateTask({ taskId, updates }) {
  const { data } = await api.patch(`/tasks/${taskId}`, updates)
  return data.task
}

export async function deleteTask(taskId) {
  await api.delete(`/tasks/${taskId}`)
}

export async function createList(name) {
  const { data } = await api.post('/lists', { name })
  return data.list
}
