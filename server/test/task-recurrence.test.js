import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import mongoose from 'mongoose'
import Task from '../src/models/Task.js'
import {
  createNextOccurrence,
  isOccurrenceDate,
  parseVirtualTaskId,
  getReminderAtForOccurrence,
  getNextOccurrenceDate,
} from '../src/services/taskRecurrence.js'

const originalUpdateOne = Task.updateOne
afterEach(() => {
  Task.updateOne = originalUpdateOne
})

function dateKey(date) {
  return date.toISOString().slice(0, 10)
}

test('daily repeats on the next calendar day', () => {
  const next = getNextOccurrenceDate(
    new Date('2026-12-13T00:00:00.000Z'),
    { frequency: 'daily', days: [] },
  )

  assert.equal(dateKey(next), '2026-12-14')
})

test('weekly repeats on the next selected weekday', () => {
  const next = getNextOccurrenceDate(
    new Date('2026-12-14T00:00:00.000Z'),
    { frequency: 'weekly', days: ['Wed', 'Fri'] },
  )

  assert.equal(dateKey(next), '2026-12-16')
})

test('weekly repeats the same selected weekday the following week', () => {
  const next = getNextOccurrenceDate(
    new Date('2026-12-14T00:00:00.000Z'),
    { frequency: 'weekly', days: ['Mon'] },
  )

  assert.equal(dateKey(next), '2026-12-21')
})

test('monthly repeats on the same day and skips months without that date', () => {
  const next = getNextOccurrenceDate(
    new Date('2026-01-31T00:00:00.000Z'),
    { frequency: 'monthly', days: [] },
  )

  assert.equal(dateKey(next), '2026-03-31')
})

test('virtual recurrence matches daily, selected weekly, and monthly dates', () => {
  const templateDate = new Date('2026-01-31T00:00:00.000Z')

  assert.equal(
    isOccurrenceDate(
      templateDate,
      new Date('2026-03-31T00:00:00.000Z'),
      { frequency: 'monthly', days: [] },
    ),
    true,
  )
  assert.equal(
    isOccurrenceDate(
      templateDate,
      new Date('2026-02-28T00:00:00.000Z'),
      { frequency: 'monthly', days: [] },
    ),
    false,
  )
  assert.equal(
    isOccurrenceDate(
      new Date('2026-12-14T00:00:00.000Z'),
      new Date('2026-12-16T00:00:00.000Z'),
      { frequency: 'weekly', days: ['Wed'] },
    ),
    true,
  )
  assert.equal(
    isOccurrenceDate(
      new Date('2026-12-14T00:00:00.000Z'),
      new Date('2026-12-15T00:00:00.000Z'),
      { frequency: 'daily', days: [] },
    ),
    true,
  )
})

test('virtual task IDs round-trip their series and date', () => {
  const seriesId = new mongoose.Types.ObjectId()
  const dueDate = new Date('2026-12-16T00:00:00.000Z')
  const taskId = `virtual:${seriesId}:2026-12-16`

  assert.deepEqual(parseVirtualTaskId(taskId), { seriesId: seriesId.toString(), dueDate })
  assert.equal(parseVirtualTaskId(seriesId.toString()), null)
})

test('recurring reminders keep their local time across daylight saving changes', () => {
  const task = {
    reminderAt: new Date('2026-03-07T14:00:00.000Z'),
    reminderTimeZone: 'America/New_York',
  }
  const nextDueDate = new Date('2026-03-08T00:00:00.000Z')

  const nextReminderAt = getReminderAtForOccurrence(task, nextDueDate)

  assert.equal(nextReminderAt.toISOString(), '2026-03-08T13:00:00.000Z')
})

test('weekly repeat requires at least one selected weekday', () => {
  assert.throws(
    () =>
      getNextOccurrenceDate(new Date('2026-12-14T00:00:00.000Z'), {
        frequency: 'weekly',
        days: [],
      }),
    /at least one selected weekday/,
  )
})

test('task schema rejects weekly repeats with no selected weekdays', async () => {
  const task = new Task({
    userId: new mongoose.Types.ObjectId(),
    title: 'Weekly task',
    dueDate: new Date('2026-12-14T00:00:00.000Z'),
    repeat: { frequency: 'weekly', days: [] },
  })

  await assert.rejects(
    task.validate(),
    (error) => Boolean(error.errors['repeat.days']),
  )
})

test('recurring occurrences are unique by series and due date', () => {
  const hasUniqueSeriesDateIndex = Task.schema.indexes().some(
    ([keys, options]) =>
      keys.seriesId === 1 &&
      keys.dueDate === 1 &&
      options.unique === true &&
      options.partialFilterExpression?.seriesId?.$type === 'objectId',
  )

  assert.equal(hasUniqueSeriesDateIndex, true)
})

test('completing a recurring occurrence upserts one next task per series date', async () => {
  const seriesId = new mongoose.Types.ObjectId()
  const userId = new mongoose.Types.ObjectId()
  const occurrences = new Map()
  Task.updateOne = async (filter, update) => {
    const key = `${filter.seriesId}:${filter.dueDate.toISOString()}`
    if (!occurrences.has(key)) {
      occurrences.set(key, update.$setOnInsert)
    }
    return { upsertedCount: 1 }
  }

  const completedTask = {
    _id: new mongoose.Types.ObjectId(),
    seriesId,
    userId,
    title: 'Daily task',
    description: '',
    color: '#d8f6df',
    dueDate: new Date('2026-12-13T00:00:00.000Z'),
    completed: true,
    listIds: [],
    repeat: { frequency: 'daily', days: [] },
    sortOrder: 0,
  }

  await createNextOccurrence(completedTask)
  await createNextOccurrence(completedTask)

  assert.equal(occurrences.size, 1)
  assert.equal(
    dateKey([...occurrences.values()][0].dueDate),
    '2026-12-14',
  )
  assert.equal([...occurrences.values()][0].completed, false)
})
