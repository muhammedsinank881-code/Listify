import { useMemo, useState } from 'react'
import { getLocalDateKey } from '../utils/date.js'
import { TaskContext } from './taskContext.js'

export function TaskProvider({ children }) {
  const [selectedDate, setSelectedDate] = useState(getLocalDateKey)
  const value = useMemo(
    () => ({ selectedDate, setSelectedDate }),
    [selectedDate],
  )

  return <TaskContext.Provider value={value}>{children}</TaskContext.Provider>
}
