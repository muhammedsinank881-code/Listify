import { Link, useSearchParams } from 'react-router-dom'
import { useTaskLists, useTaskSummary } from '../../hooks/useTaskQueries.js'
import { useTasks } from '../../hooks/useTasks.js'
import { getLocalDateKey } from '../../utils/date.js'
import Brand from '../common/Brand.jsx'
import MiniCalendar from './MiniCalendar.jsx'

function Sidebar() {
  const { setSelectedDate } = useTasks()
  const { data: lists = [], isError: listError } = useTaskLists()
  const {
    data: todaySummary,
    isError: summaryError,
  } = useTaskSummary(getLocalDateKey())
  const [searchParams] = useSearchParams()
  const selectedListId = searchParams.get('listId')

  return (
    <aside className="workspace-sidebar">
      <div className="sidebar-brand">
        <Brand className="brand workspace-brand" />
      </div>
      <MiniCalendar />
      <nav className="sidebar-navigation" aria-label="Task views">
        <h2>Tasks</h2>
        <Link
          className={`sidebar-link ${!selectedListId ? 'is-active' : ''}`}
          onClick={() => setSelectedDate(getLocalDateKey())}
          to="/dashboard"
        >
          <span>Today</span>
          <span>{todaySummary?.total ?? 0}</span>
        </Link>
        <h2 className="sidebar-list-heading">Lists</h2>
        {lists.map((list) => (
          <Link
            className={`sidebar-link ${selectedListId === list.id ? 'is-active' : ''}`}
            key={list.id}
            to={`/dashboard?listId=${encodeURIComponent(list.id)}`}
          >
            <span>{list.name}</span>
            <span>{list.taskCount}</span>
          </Link>
        ))}
        {(listError || summaryError) && (
          <p className="sidebar-error" role="alert">
            Unable to load your task counts or lists.
          </p>
        )}
      </nav>
    </aside>
  )
}

export default Sidebar
