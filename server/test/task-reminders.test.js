import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import mongoose from 'mongoose'
import Task from '../src/models/Task.js'
import { getUpcomingReminders } from '../src/controllers/taskController.js'

const originalFind = Task.find
afterEach(() => {
  Task.find = originalFind
})

test('upcoming reminders are owner-scoped, time-bounded, projected and capped', async () => {
  const userId = new mongoose.Types.ObjectId()
  const reminderAt = new Date('2026-12-14T09:00:00.000Z')
  const taskId = new mongoose.Types.ObjectId()
  let capturedFilter
  let capturedProjection
  let capturedLimit

  Task.find = (filter) => {
    capturedFilter = filter
    return {
      select(projection) {
        capturedProjection = projection
        return this
      },
      sort() {
        return this
      },
      limit(limit) {
        capturedLimit = limit
        return this
      },
      lean: async () => [
        {
          _id: taskId,
          title: 'Review',
          description: '',
          color: '#d8f6df',
          dueDate: new Date('2026-12-14T00:00:00.000Z'),
          reminderAt,
          reminderTimeZone: 'Asia/Kolkata',
          completed: false,
          listIds: [],
          repeat: null,
          sortOrder: 0,
          createdAt: reminderAt,
          updatedAt: reminderAt,
        },
      ],
    }
  }

  const response = {
    statusCode: null,
    body: null,
    status(statusCode) {
      this.statusCode = statusCode
      return this
    },
    json(body) {
      this.body = body
      return this
    },
  }

  await getUpcomingReminders(
    {
      user: { sub: userId.toString() },
      query: {
        from: '2026-12-13T00:00:00.000Z',
        to: '2026-12-20T00:00:00.000Z',
      },
    },
    response,
  )

  assert.equal(capturedFilter.userId, userId.toString())
  assert.equal(capturedFilter.completed, false)
  assert.deepEqual(capturedFilter.reminderAt, {
    $gte: new Date('2026-12-13T00:00:00.000Z'),
    $lt: new Date('2026-12-20T00:00:00.000Z'),
  })
  assert.match(capturedProjection, /reminderAt reminderTimeZone/)
  assert.equal(capturedLimit, 500)
  assert.equal(response.statusCode, 200)
  assert.equal(response.body.reminders[0].id, taskId.toString())
  assert.equal(response.body.reminders[0].reminderTimeZone, 'Asia/Kolkata')
  assert.equal(response.body.reminders[0].reminderAt, reminderAt.toISOString())
})

test('task schema rejects an invalid reminder time zone', async () => {
  const task = new Task({
    userId: new mongoose.Types.ObjectId(),
    title: 'Review',
    dueDate: new Date('2026-12-14T00:00:00.000Z'),
    reminderAt: new Date('2026-12-14T09:00:00.000Z'),
    reminderTimeZone: 'Not/A_Time_Zone',
  })

  await assert.rejects(
    task.validate(),
    (error) => Boolean(error.errors.reminderTimeZone),
  )
})
