import mongoose from 'mongoose'
import Task from '../models/Task.js'

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const virtualTaskPrefix = 'virtual:'

function getTimeZoneParts(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)

  return Object.fromEntries(
    parts
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, Number(part.value)]),
  )
}

function toZonedDateTime(dateKey, timeParts, timeZone) {
  const [year, month, day] = dateKey.split('-').map(Number)
  const desiredUtc = Date.UTC(
    year,
    month - 1,
    day,
    timeParts.hour,
    timeParts.minute,
    timeParts.second,
  )
  let timestamp = desiredUtc

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const localParts = getTimeZoneParts(new Date(timestamp), timeZone)
    const localAsUtc = Date.UTC(
      localParts.year,
      localParts.month - 1,
      localParts.day,
      localParts.hour,
      localParts.minute,
      localParts.second,
    )
    const adjustment = desiredUtc - localAsUtc
    timestamp += adjustment
    if (adjustment === 0) break
  }

  return new Date(timestamp)
}

export function getNextOccurrenceDate(dueDate, repeat) {
  if (!(dueDate instanceof Date) || Number.isNaN(dueDate.getTime())) {
    throw new TypeError('A valid task due date is required.')
  }

  const nextDate = new Date(dueDate)

  if (repeat.frequency === 'daily') {
    nextDate.setUTCDate(nextDate.getUTCDate() + 1)
    return nextDate
  }

  if (repeat.frequency === 'weekly') {
    if (!repeat.days?.length) {
      throw new Error('Weekly recurrence requires at least one selected weekday.')
    }

    for (let daysAhead = 1; daysAhead <= 7; daysAhead += 1) {
      nextDate.setTime(dueDate.getTime())
      nextDate.setUTCDate(dueDate.getUTCDate() + daysAhead)
      if (repeat.days.includes(weekdays[nextDate.getUTCDay()])) {
        return nextDate
      }
    }
    throw new Error('Unable to calculate the next weekly occurrence.')
  }

  if (repeat.frequency === 'monthly') {
    const dayOfMonth = dueDate.getUTCDate()

    for (let monthsAhead = 1; monthsAhead <= 12; monthsAhead += 1) {
      const monthIndex = dueDate.getUTCMonth() + monthsAhead
      const year = dueDate.getUTCFullYear() + Math.floor(monthIndex / 12)
      const month = monthIndex % 12
      const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()

      if (dayOfMonth <= daysInMonth) {
        return new Date(Date.UTC(year, month, dayOfMonth))
      }
    }
    throw new Error('Unable to calculate the next monthly occurrence.')
  }

  throw new Error(`Unsupported repeat frequency: ${repeat.frequency}`)
}

export function isOccurrenceDate(templateDueDate, occurrenceDate, repeat) {
  if (
    !(templateDueDate instanceof Date) ||
    Number.isNaN(templateDueDate.getTime()) ||
    !(occurrenceDate instanceof Date) ||
    Number.isNaN(occurrenceDate.getTime())
  ) {
    return false
  }

  if (occurrenceDate.getTime() <= templateDueDate.getTime()) return false

  if (repeat.frequency === 'daily') {
    const difference = occurrenceDate.getTime() - templateDueDate.getTime()
    return difference > 0 && difference % (24 * 60 * 60 * 1000) === 0
  }

  if (repeat.frequency === 'weekly') {
    return repeat.days?.includes(weekdays[occurrenceDate.getUTCDay()]) ?? false
  }

  if (repeat.frequency === 'monthly') {
    const monthDifference =
      (occurrenceDate.getUTCFullYear() - templateDueDate.getUTCFullYear()) * 12 +
      occurrenceDate.getUTCMonth() -
      templateDueDate.getUTCMonth()

    return (
      monthDifference > 0 &&
      occurrenceDate.getUTCDate() === templateDueDate.getUTCDate()
    )
  }

  return false
}

export function createVirtualTaskId(seriesId, dueDate) {
  return `${virtualTaskPrefix}${seriesId}:${dueDate.toISOString().slice(0, 10)}`
}

export function parseVirtualTaskId(taskId) {
  if (typeof taskId !== 'string' || !taskId.startsWith(virtualTaskPrefix)) {
    return null
  }

  const [, seriesId, dateKey] = taskId.split(':')
  if (!mongoose.isValidObjectId(seriesId)) return null

  const dueDate = new Date(`${dateKey}T00:00:00.000Z`)
  if (
    Number.isNaN(dueDate.getTime()) ||
    dueDate.toISOString().slice(0, 10) !== dateKey
  ) {
    return null
  }

  return { seriesId, dueDate }
}

export function getReminderAtForOccurrence(task, dueDate) {
  if (!task.reminderAt) return null

  const timeZone = task.reminderTimeZone || 'UTC'
  const localTime = getTimeZoneParts(task.reminderAt, timeZone)
  const dateKey = dueDate.toISOString().slice(0, 10)

  return toZonedDateTime(dateKey, localTime, timeZone)
}

export async function createNextOccurrence(task) {
  if (!task.repeat) return

  const seriesId = task.seriesId || task._id
  const dueDate = getNextOccurrenceDate(task.dueDate, task.repeat)

  if (!task.seriesId) {
    await Task.updateOne(
      { _id: task._id, userId: task.userId },
      { $set: { seriesId } },
    )
  }

  const nextTask = {
    userId: task.userId,
    title: task.title,
    description: task.description,
    color: task.color,
    dueDate,
    reminderAt: getReminderAtForOccurrence(task, dueDate),
    reminderTimeZone: task.reminderTimeZone || null,
    completed: false,
    listIds: task.listIds,
    repeat: task.repeat,
    sortOrder: task.sortOrder || 0,
    seriesId,
  }

  try {
    await Task.updateOne(
      { seriesId, dueDate },
      { $setOnInsert: nextTask },
      { upsert: true, runValidators: true, setDefaultsOnInsert: true },
    )
  } catch (error) {
    if (error.code !== 11000) throw error

    const existingOccurrence = await Task.exists({ seriesId, dueDate })
    if (!existingOccurrence) throw error
  }
}

export function createTaskSeriesId() {
  return new mongoose.Types.ObjectId()
}
