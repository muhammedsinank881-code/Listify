const frequencies = ['Daily', 'Weekly', 'Monthly']
const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function RepeatSettings({
  enabled,
  frequency,
  selectedDays,
  onEnabledChange,
  onFrequencyChange,
  onDaysChange,
}) {
  const repeatUnit = {
    Daily: 'day',
    Weekly: 'week',
    Monthly: 'month',
  }[frequency]

  const toggleDay = (day) => {
    onDaysChange(
      selectedDays.includes(day)
        ? selectedDays.filter((selectedDay) => selectedDay !== day)
        : [...selectedDays, day],
    )
  }

  return (
    <section className="repeat-settings" aria-labelledby="repeat-heading">
      <div className="repeat-settings-heading">
        <h3 id="repeat-heading">Repeat</h3>
        <button
          className={`switch ${enabled ? 'is-on' : ''}`}
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label="Repeat this task"
          onClick={() => onEnabledChange(!enabled)}
        >
          <span />
        </button>
      </div>
      <p className="settings-description">Set a cycle for your task</p>
      <div
        className={`repeat-controls ${enabled ? '' : 'is-disabled'}`}
        aria-disabled={!enabled}
      >
        <div className="frequency-options" role="group" aria-label="Repeat frequency">
          {frequencies.map((option) => (
            <button
              aria-pressed={frequency === option}
              key={option}
              onClick={() => onFrequencyChange(option)}
              type="button"
            >
              {option}
            </button>
          ))}
        </div>
        {frequency === 'Weekly' && (
          <div className="weekday-options" role="group" aria-label="Repeat on days">
            {weekdays.map((day) => (
              <button
                aria-pressed={selectedDays.includes(day)}
                className={selectedDays.includes(day) ? 'is-selected' : ''}
                key={day}
                onClick={() => toggleDay(day)}
                type="button"
              >
                {day}
              </button>
            ))}
          </div>
        )}
        <div className="repeat-summary">
          <span>Repeat</span>
          <span>
            Every {repeatUnit} <span aria-hidden="true">›</span>
          </span>
        </div>
      </div>
    </section>
  )
}

export default RepeatSettings
