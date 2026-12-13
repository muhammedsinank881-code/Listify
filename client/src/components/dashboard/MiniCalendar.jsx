import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTasks } from '../../hooks/useTasks.js'
import { getLocalDateKey } from '../../utils/date.js'

const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function parseDateKey(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number)
  return new Date(year, month - 1, day)
}

function sameDay(first, second) {
  return getLocalDateKey(first) === getLocalDateKey(second)
}

function MiniCalendar() {
  const { selectedDate, setSelectedDate } = useTasks()
  const selectedDateValue = parseDateKey(selectedDate)
  const [displayedMonth, setDisplayedMonth] = useState(
    () =>
      new Date(
        selectedDateValue.getFullYear(),
        selectedDateValue.getMonth(),
        1,
      ),
  )

  const year = displayedMonth.getFullYear()
  const month = displayedMonth.getMonth()
  const firstDayOffset = (new Date(year, month, 1).getDay() + 6) % 7
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cellCount = Math.ceil((firstDayOffset + daysInMonth) / 7) * 7
  const dates = Array.from({ length: cellCount }, (_, index) => {
    const day = index - firstDayOffset + 1
    return new Date(year, month, day)
  })

  const changeMonth = (amount) => {
    setDisplayedMonth(new Date(year, month + amount, 1))
  }

  const selectDate = (date) => {
    setSelectedDate(getLocalDateKey(date))
    if (date.getMonth() !== month || date.getFullYear() !== year) {
      setDisplayedMonth(new Date(date.getFullYear(), date.getMonth(), 1))
    }
  }

  return (
    <section className="mini-calendar" aria-label="Calendar">
      <div className="calendar-heading">
        <button
          type="button"
          aria-label="Previous month"
          onClick={() => changeMonth(-1)}
        >
          <ChevronLeft size={14} />
        </button>
        <span>{displayedMonth.toLocaleString('en', { month: 'long' })}</span>
        <span className="calendar-year">{year}</span>
        <button
          type="button"
          aria-label="Next month"
          onClick={() => changeMonth(1)}
        >
          <ChevronRight size={14} />
        </button>
      </div>
      <div className="calendar-grid calendar-weekdays" aria-hidden="true">
        {weekDays.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <div className="calendar-grid">
        {dates.map((date) => {
          const isCurrentMonth = date.getMonth() === month
          const isToday = sameDay(date, new Date())
          const isSelected = sameDay(date, selectedDateValue)
          const dateKey = getLocalDateKey(date)

          return (
            <button
              className={[
                'calendar-day',
                !isCurrentMonth && 'calendar-day--outside',
                isToday && 'calendar-day--today',
                isSelected && 'calendar-day--selected',
              ]
                .filter(Boolean)
                .join(' ')}
              type="button"
              aria-label={date.toLocaleDateString()}
              aria-pressed={isSelected}
              key={dateKey}
              onClick={() => selectDate(date)}
            >
              {date.getDate()}
            </button>
          )
        })}
      </div>
    </section>
  )
}

export default MiniCalendar
