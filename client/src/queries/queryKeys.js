export const queryKeys = {
  tasks: (userId) => ['tasks', userId],
  taskList: (userId, filters) => ['tasks', userId, filters],
  task: (userId, taskId) => ['task', userId, taskId],
  lists: (userId) => ['lists', userId],
  summaries: (userId) => ['task-summaries', userId],
  summary: (userId, date) => ['task-summaries', userId, date],
  reminders: (userId) => ['task-reminders', userId],
}
