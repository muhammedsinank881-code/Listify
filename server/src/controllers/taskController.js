import mongoose from 'mongoose'
import List from '../models/List.js'
import Task from '../models/Task.js'
import {
  createNextOccurrence,
  createTaskSeriesId,
} from '../services/taskRecurrence.js'

const taskProjection =
  '_id title description color dueDate reminderAt reminderTimeZone completed listIds repeat sortOrder seriesId createdAt updatedAt'

function getDateRange(dateKey) {
  const start = new Date(`${dateKey}T00:00:00.000Z`)
  const end = new Date(start)
  end.setUTCDate(end.getUTCDate() + 1)

  return { start, end }
}

function serializeTask(task) {
  return {
    id: task._id.toString(),
    title: task.title,
    description: task.description,
    color: task.color,
    dueDate: task.dueDate.toISOString().slice(0, 10),
    reminderAt: task.reminderAt?.toISOString() || null,
    reminderTimeZone: task.reminderTimeZone || null,
    completed: task.completed,
    listIds: task.listIds.map(String),
    repeat: task.repeat,
    sortOrder: task.sortOrder || 0,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
  }
}

function decodeCursor(cursor) {
  try {
    const parsed = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'))
    const dueDate = new Date(parsed.dueDate)

    if (
      !mongoose.isValidObjectId(parsed.id) ||
      Number.isNaN(dueDate.getTime()) ||
      dueDate.toISOString() !== parsed.dueDate ||
      !Number.isInteger(parsed.sortOrder) ||
      parsed.sortOrder < 0
    ) {
      return null
    }

    return { dueDate, sortOrder: parsed.sortOrder, id: parsed.id }
  } catch {
    return null
  }
}

function normalizeRepeat(repeat) {
  if (!repeat) return null

  return {
    frequency: repeat.frequency.toLowerCase(),
    days: repeat.days || [],
  }
}

async function validateOwnedLists(listIds, userId) {
  if (!listIds?.length) return true

  if (new Set(listIds).size !== listIds.length) return false

  const count = await List.countDocuments({
    _id: { $in: listIds },
    userId,
  })

  return count === listIds.length
}

export async function getTasks(req, res) {
  const userId = req.user.sub
  const filter = { userId }

  if (req.query.listId) {
    filter.listIds = req.query.listId
  } else {
    const dateKey = req.query.date || new Date().toISOString().slice(0, 10)
    const { start, end } = getDateRange(dateKey)
    filter.dueDate = { $gte: start, $lt: end }
  }

  if (req.query.completed !== undefined) {
    filter.completed = req.query.completed === 'true'
  }

  let cursor = null
  if (req.query.cursor) {
    cursor = decodeCursor(req.query.cursor)
    if (!cursor) {
      return res.status(400).json({ message: 'Task cursor is invalid.' })
    }

    filter.$or = [
      { dueDate: { $gt: cursor.dueDate } },
      {
        dueDate: cursor.dueDate,
        sortOrder: { $gt: cursor.sortOrder },
      },
      {
        dueDate: cursor.dueDate,
        sortOrder: cursor.sortOrder,
        _id: { $gt: cursor.id },
      },
    ]
  }

  const foundTasks = await Task.find(filter)
    .select(taskProjection)
    .sort({ dueDate: 1, sortOrder: 1, _id: 1 })
    .limit(51)
    .lean()
  const hasMore = foundTasks.length > 50
  const tasks = foundTasks.slice(0, 50)
  const lastTask = tasks[tasks.length - 1]
  const nextCursor =
    hasMore && lastTask
      ? Buffer.from(
          JSON.stringify({
            dueDate: lastTask.dueDate.toISOString(),
            sortOrder: lastTask.sortOrder || 0,
            id: lastTask._id.toString(),
          }),
        ).toString('base64url')
      : null

  return res.status(200).json({
    tasks: tasks.map(serializeTask),
    nextCursor,
  })
}

export async function getTask(req, res) {
  const task = await Task.findOne({
    _id: req.params.id,
    userId: req.user.sub,
  })
    .select(taskProjection)
    .lean()

  if (!task) {
    return res.status(404).json({ message: 'Task not found.' })
  }

  return res.status(200).json({ task: serializeTask(task) })
}

export async function getTaskSummary(req, res) {
  const dateKey = req.query.date || new Date().toISOString().slice(0, 10)
  const { start, end } = getDateRange(dateKey)
  const userId = new mongoose.Types.ObjectId(req.user.sub)
  const [summary] = await Task.aggregate([
    {
      $match: {
        userId,
        dueDate: { $gte: start, $lt: end },
      },
    },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        completed: {
          $sum: { $cond: ['$completed', 1, 0] },
        },
      },
    },
  ]).option({ maxTimeMS: 2000 })

  return res.status(200).json({
    total: summary?.total || 0,
    completed: summary?.completed || 0,
  })
}

export async function getUpcomingReminders(req, res) {
  const reminders = await Task.find({
    userId: req.user.sub,
    completed: false,
    reminderAt: {
      $gte: new Date(req.query.from),
      $lt: new Date(req.query.to),
    },
  })
    .select(taskProjection)
    .sort({ reminderAt: 1, _id: 1 })
    .limit(500)
    .lean()

  return res.status(200).json({ reminders: reminders.map(serializeTask) })
}

export async function createTask(req, res) {
  const userId = req.user.sub
  const listIds = req.body.listIds || []
  const repeat = normalizeRepeat(req.body.repeat)

  if (!(await validateOwnedLists(listIds, userId))) {
    return res.status(400).json({ message: 'One or more selected lists are invalid.' })
  }

  const taskId = createTaskSeriesId()
  const task = await Task.create({
    _id: taskId,
    userId,
    ...(repeat ? { seriesId: taskId } : {}),
    title: req.body.title,
    description: req.body.description || '',
    color: req.body.color,
    dueDate: new Date(`${req.body.dueDate}T00:00:00.000Z`),
    reminderAt: req.body.reminderAt ? new Date(req.body.reminderAt) : null,
    reminderTimeZone: req.body.reminderAt
      ? req.body.reminderTimeZone
      : null,
    listIds,
    repeat,
  })

  return res.status(201).json({ task: serializeTask(task) })
}

export async function updateTask(req, res) {
  const updates = {}
  const allowedFields = [
    'title',
    'description',
    'color',
    'completed',
    'sortOrder',
    'reminderTimeZone',
  ]

  for (const field of allowedFields) {
    if (Object.hasOwn(req.body, field)) updates[field] = req.body[field]
  }

  if (Object.hasOwn(req.body, 'dueDate')) {
    updates.dueDate = new Date(`${req.body.dueDate}T00:00:00.000Z`)
  }

  if (Object.hasOwn(req.body, 'reminderAt')) {
    updates.reminderAt = req.body.reminderAt
      ? new Date(req.body.reminderAt)
      : null
    if (!req.body.reminderAt) updates.reminderTimeZone = null
  }

  if (Object.hasOwn(req.body, 'listIds')) {
    if (!(await validateOwnedLists(req.body.listIds, req.user.sub))) {
      return res.status(400).json({ message: 'One or more selected lists are invalid.' })
    }
    updates.listIds = req.body.listIds
  }

  if (Object.hasOwn(req.body, 'repeat')) {
    updates.repeat = normalizeRepeat(req.body.repeat)
  }

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ message: 'No task fields were provided.' })
  }

  const task = await Task.findOneAndUpdate(
    { _id: req.params.id, userId: req.user.sub },
    { $set: updates },
    { new: true, runValidators: true, context: 'query' },
  )
    .select(taskProjection)
    .lean()

  if (!task) {
    return res.status(404).json({ message: 'Task not found.' })
  }

  if (req.body.completed === true && task.repeat) {
    await createNextOccurrence(task)
  }

  return res.status(200).json({ task: serializeTask(task) })
}

export async function deleteTask(req, res) {
  const result = await Task.deleteOne({
    _id: req.params.id,
    userId: req.user.sub,
  })

  if (result.deletedCount === 0) {
    return res.status(404).json({ message: 'Task not found.' })
  }

  return res.status(204).end()
}
