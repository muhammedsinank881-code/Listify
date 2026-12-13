import { Link, useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import TaskLayout from '../components/dashboard/TaskLayout.jsx'
import TaskList from '../components/dashboard/TaskList.jsx'
import { useTasks } from '../hooks/useTasks.js'
import { useTaskList, useTaskLists } from '../hooks/useTaskQueries.js'
import { getLocalDateKey } from '../utils/date.js'

function Dashboard() {
  const { selectedDate } = useTasks()
  const [searchParams] = useSearchParams()
  const selectedListId = searchParams.get('listId')
  const taskQuery = useTaskList({
    date: selectedDate,
    listId: selectedListId || undefined,
  })
  const listsQuery = useTaskLists()
  const tasks = taskQuery.tasks
  const lists = listsQuery.data || []
  const selectedList = lists.find((list) => list.id === selectedListId)
  const [year, month, day] = selectedDate.split('-').map(Number)
  const dateTitle =
    selectedDate === getLocalDateKey()
      ? 'Today'
      : new Date(year, month - 1, day).toLocaleDateString(undefined, {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        })

  return (
    <TaskLayout>
      <section className="dashboard-view" aria-labelledby="task-view-title">
        <h1 id="task-view-title">{selectedList?.name || dateTitle}</h1>
        <TaskList
          tasks={tasks}
          isLoading={taskQuery.isPending}
          isLoadingMore={taskQuery.isFetchingNextPage}
          hasMore={taskQuery.hasNextPage}
          error={
            taskQuery.isError
              ? 'Unable to load your tasks. Please try again.'
              : ''
          }
          onLoadMore={taskQuery.fetchNextPage}
        />
      </section>
      <Link
        className="floating-add-button"
        to="/tasks/new"
        aria-label="Create a new task"
        title="Create a new task"
      >
        <Plus size={22} strokeWidth={3} />
      </Link>
    </TaskLayout>
  )
}

export default Dashboard
