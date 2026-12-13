import { useState } from 'react'
import { BellRing } from 'lucide-react'

function getPermission() {
  if (!('Notification' in window)) return 'unsupported'
  if (!window.isSecureContext) return 'insecure'
  return Notification.permission
}

function ReminderSettings({ enabled, value, onEnabledChange, onChange }) {
  const [permission, setPermission] = useState(getPermission)

  const requestPermission = async () => {
    if (!('Notification' in window) || !window.isSecureContext) {
      setPermission(getPermission())
      return
    }

    setPermission(await Notification.requestPermission())
    if (Notification.permission === 'granted') {
      window.dispatchEvent(new Event('listify:notification-permission'))
    }
  }

  const permissionMessage = {
    default: 'Allow desktop notifications to receive reminders.',
    denied: 'Notifications are blocked. Allow them in your browser site settings.',
    unsupported: 'This browser does not support desktop notifications.',
    insecure: 'Desktop notifications require HTTPS or localhost.',
  }[permission]

  return (
    <section className="reminder-settings" aria-labelledby="reminder-heading">
      <div className="repeat-settings-heading">
        <h3 id="reminder-heading">Task reminder</h3>
        <button
          className={`switch ${enabled ? 'is-on' : ''}`}
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label="Set a reminder for this task"
          onClick={() => onEnabledChange(!enabled)}
        >
          <span />
        </button>
      </div>
      <p className="settings-description">
        Choose when Listify should notify you
      </p>
      {enabled && (
        <label className="reminder-time-label">
          Reminder date and time
          <input
            aria-label="Reminder date and time"
            onChange={(event) => onChange(event.target.value)}
            required
            type="datetime-local"
            value={value}
          />
        </label>
      )}
      <div className="reminder-permission">
        <p>{permissionMessage}</p>
        {(permission === 'default' || permission === 'denied') && (
          <button
            className="reminder-permission-button"
            disabled={permission === 'denied'}
            onClick={requestPermission}
            type="button"
          >
            <BellRing size={14} />
            Enable notifications
          </button>
        )}
        {permission === 'granted' && (
          <span className="reminder-permission-granted">
            Desktop notifications enabled
          </span>
        )}
      </div>
    </section>
  )
}

export default ReminderSettings
