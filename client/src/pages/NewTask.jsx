import { useParams } from 'react-router-dom'
import TaskForm from '../components/tasks/TaskForm.jsx'
import TaskLayout from '../components/dashboard/TaskLayout.jsx'

function NewTask() {
  const { taskId } = useParams()

  return (
    <TaskLayout>
      <TaskForm taskId={taskId} />
    </TaskLayout>
  )
}

export default NewTask
