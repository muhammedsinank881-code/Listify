import { useMemo, useState } from 'react'
import { Check, SmilePlus } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useTaskMutations } from '../../hooks/useTaskMutations.js'
import { useTask, useTaskLists } from '../../hooks/useTaskQueries.js'
import { useTasks } from '../../hooks/useTasks.js'
import { getApiErrorMessage } from '../../utils/apiError.js'
import ColorPicker from './ColorPicker.jsx'
import ReminderSettings from './ReminderSettings.jsx'
import RepeatSettings from './RepeatSettings.jsx'
import TagsSelector from './TagsSelector.jsx'

function getLocalDateTimeValue(value) {
  const date = value ? new Date(value) : new Date(Date.now() + 60 * 60 * 1000)
  const pad = (part) => String(part).padStart(2, '0')

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function TaskForm({ taskId }) {
  const { selectedDate } = useTasks()
  const listsQuery = useTaskLists()
  const taskQuery = useTask(taskId)

  if (taskId && taskQuery.isPending) {
    return (
      <p className="empty-task-message" role="status">
        Loading task...
      </p>
    )
  }

  if (taskId && taskQuery.isError) {
    return (
      <div>
        <p className="task-form-error" role="alert">
          {getApiErrorMessage(taskQuery.error, 'Unable to load this task.')}
        </p>
        <Link className="task-cancel-button" to="/dashboard">
          Cancel
        </Link>
      </div>
    )
  }

  return (
    <TaskFormFields
      key={taskId || 'new-task'}
      task={taskQuery.data}
      selectedDate={selectedDate}
      lists={listsQuery.data || []}
      listsError={listsQuery.isError ? listsQuery.error : null}
    />
  )
}

function TaskFormFields({ task, selectedDate, lists, listsError }) {
  const navigate = useNavigate()
  const { createList, createTask, updateTask } = useTaskMutations()
  const isEditing = Boolean(task)
  const [title, setTitle] = useState(task?.title || '')
  const [description, setDescription] = useState(task?.description || '')
  const [color, setColor] = useState(task?.color || '#d8f6df')
  const [dueDate, setDueDate] = useState(task?.dueDate || selectedDate)
  const [reminderEnabled, setReminderEnabled] = useState(
    Boolean(task?.reminderAt),
  )
  const [reminderLocal, setReminderLocal] = useState(() =>
    getLocalDateTimeValue(task?.reminderAt),
  )
  const [repeatEnabled, setRepeatEnabled] = useState(Boolean(task?.repeat))
  const [frequency, setFrequency] = useState(() => {
    if (!task?.repeat) return 'Weekly'
    return task.repeat.frequency[0].toUpperCase() + task.repeat.frequency.slice(1)
  })
  const [selectedDays, setSelectedDays] = useState(
    task?.repeat?.days || ['Mon', 'Wed', 'Fri'],
  )
  const [selectedLists, setSelectedLists] = useState(task?.listIds || [])
  const [newLists, setNewLists] = useState([])
  const [submitError, setSubmitError] = useState('')

  const visibleLists = useMemo(
    () => [
      ...lists,
      ...newLists.map((name) => ({ id: `new:${name}`, name })),
    ],
    [lists, newLists],
  )

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitError('')

    if (repeatEnabled && frequency === 'Weekly' && selectedDays.length === 0) {
      setSubmitError('Select at least one weekday for a weekly repeat.')
      return
    }

    const reminderDate = reminderEnabled ? new Date(reminderLocal) : null
    if (
      reminderEnabled &&
      (!reminderLocal ||
        Number.isNaN(reminderDate.getTime()) ||
        reminderDate.getTime() <= Date.now())
    ) {
      setSubmitError('Choose a reminder time in the future.')
      return
    }

    try {
      const newListIds = selectedLists.filter((listId) =>
        listId.startsWith('new:'),
      )
      const createdLists = await Promise.all(
        newListIds.map((listId) => createList.mutateAsync(listId.slice(4))),
      )
      const createdIdsByTemporaryId = new Map(
        createdLists.map((list, index) => [newListIds[index], list.id]),
      )
      const listIds = selectedLists.map(
        (listId) => createdIdsByTemporaryId.get(listId) || listId,
      )
      const taskInput = {
        title: title.trim(),
        description: description.trim(),
        color,
        dueDate,
        listIds,
        reminderAt: reminderEnabled ? reminderDate.toISOString() : null,
        reminderTimeZone: reminderEnabled
          ? Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
          : null,
        repeat: repeatEnabled
          ? {
              frequency,
              days: frequency === 'Weekly' ? selectedDays : [],
            }
          : null,
      }

      if (isEditing) {
        await updateTask.mutateAsync({ taskId: task.id, updates: taskInput })
      } else {
        await createTask.mutateAsync(taskInput)
      }
      navigate('/dashboard')
    } catch (requestError) {
      setSubmitError(
        getApiErrorMessage(requestError, 'Unable to save this task. Try again.'),
      )
    }
  }

  const isSaving =
    createList.isPending || createTask.isPending || updateTask.isPending

  return (
    <form className="task-form" onSubmit={handleSubmit}>
      <div className="new-task-heading">
        <h1>{isEditing ? 'Edit Task' : 'New Task'}</h1>
        <SmilePlus aria-hidden="true" size={24} strokeWidth={2.5} />
      </div>
      <div className="task-fields">
        <label className="visually-hidden" htmlFor="task-title">
          Name your task
        </label>
        <input
          autoComplete="off"
          id="task-title"
          maxLength={120}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Name your new task"
          required
          value={title}
        />
        <label className="visually-hidden" htmlFor="task-description">
          Describe your task
        </label>
        <input
          id="task-description"
          maxLength={2000}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Describe your new task"
          value={description}
        />
        <label className="visually-hidden" htmlFor="task-due-date">
          Due date
        </label>
        <input
          id="task-due-date"
          onChange={(event) => setDueDate(event.target.value)}
          required
          type="date"
          value={dueDate}
        />
      </div>
      <ColorPicker value={color} onChange={setColor} />
      <div className="task-settings">
        <RepeatSettings
          enabled={repeatEnabled}
          frequency={frequency}
          selectedDays={selectedDays}
          onEnabledChange={setRepeatEnabled}
          onFrequencyChange={setFrequency}
          onDaysChange={setSelectedDays}
        />
        <ReminderSettings
          enabled={reminderEnabled}
          value={reminderLocal}
          onEnabledChange={setReminderEnabled}
          onChange={setReminderLocal}
        />
        <TagsSelector
          lists={visibleLists}
          selectedLists={selectedLists}
          onAddList={(name) =>
            setNewLists((current) =>
              current.some(
                (existingName) =>
                  existingName.toLowerCase() === name.toLowerCase(),
              )
                ? current
                : [...current, name],
            )
          }
          onChange={setSelectedLists}
        />
      </div>
      {(submitError || listsError) && (
        <p className="task-form-error" role="alert">
          {submitError ||
            getApiErrorMessage(listsError, 'Unable to load task lists.')}
        </p>
      )}
      <Link className="task-cancel-button" to="/dashboard">
        Cancel
      </Link>
      <button
        className="task-save-button"
        disabled={isSaving}
        type="submit"
        aria-label={isEditing ? 'Save task changes' : 'Create task'}
      >
        <Check size={23} strokeWidth={3} />
      </button>
    </form>
  )
}

export default TaskForm
