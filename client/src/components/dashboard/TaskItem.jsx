import { Link } from 'react-router-dom'
import { Pencil, Repeat2, Trash2 } from 'lucide-react'
import { toast } from 'react-toastify'
import { useTaskMutations } from '../../hooks/useTaskMutations.js'
import { getApiErrorMessage } from '../../utils/apiError.js'

function TaskItem({ task }) {
  const { deleteTask, updateTask } = useTaskMutations()

  const handleToggle = async () => {
    try {
      await updateTask.mutateAsync({
        taskId: task.id,
        updates: { completed: !task.completed },
      })
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Unable to update this task.'))
    }
  }

  const handleDelete = async () => {
    try {
      await deleteTask.mutateAsync(task.id)
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Unable to delete this task.'))
    }
  }

  return (
    <article className="task-item" style={{ backgroundColor: task.color }}>
      <input
        aria-label={`Mark ${task.title} as completed`}
        checked={task.completed}
        onChange={handleToggle}
        type="checkbox"
      />
      <span className={task.completed ? 'task-item-title is-complete' : 'task-item-title'}>
        {task.title}
      </span>
      {task.repeat && (
        <span className="task-repeat-indicator" title="Repeating task">
          <Repeat2 size={14} aria-hidden="true" />
        </span>
      )}
      <div className="task-item-actions">
        <Link
          aria-label={`Edit ${task.title}`}
          className="task-item-action"
          to={`/tasks/${task.id}/edit`}
          title="Edit task"
        >
          <Pencil size={15} />
        </Link>
        <button
          aria-label={`Delete ${task.title}`}
          className="task-item-action"
          disabled={deleteTask.isPending}
          onClick={handleDelete}
          title="Delete task"
          type="button"
        >
          <Trash2 size={15} />
        </button>
      </div>
    </article>
  )
}

export default TaskItem
