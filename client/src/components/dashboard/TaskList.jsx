import TaskItem from './TaskItem.jsx'

function TaskList({
  tasks,
  isLoading,
  isLoadingMore,
  hasMore,
  error,
  onLoadMore,
}) {
  if (isLoading) {
    return (
      <p className="empty-task-message" role="status">
        Loading tasks...
      </p>
    )
  }

  if (error && tasks.length === 0) {
    return (
      <p className="task-error-message" role="alert">
        {error}
      </p>
    )
  }

  if (tasks.length === 0) {
    return <p className="empty-task-message">No tasks here yet.</p>
  }

  return (
    <>
      <div className="task-list">
        {tasks.map((task) => (
          <TaskItem key={task.id} task={task} />
        ))}
      </div>
      {error && (
        <p className="task-error-message" role="alert">
          {error}
        </p>
      )}
      {hasMore && (
        <button
          className="load-more-tasks"
          disabled={isLoadingMore}
          onClick={onLoadMore}
          type="button"
        >
          {isLoadingMore ? 'Loading...' : 'Load more tasks'}
        </button>
      )}
    </>
  )
}

export default TaskList
