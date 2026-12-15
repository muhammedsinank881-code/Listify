import { Router } from 'express'
import mongoose from 'mongoose'
import { body, param, query } from 'express-validator'
import {
  createTask,
  deleteTask,
  getTask,
  getTasks,
  getTaskSummary,
  getUpcomingReminders,
  updateTask,
} from '../controllers/taskController.js'
import { parseVirtualTaskId } from '../services/taskRecurrence.js'
import { authMiddleware } from '../middleware/authMiddleware.js'
import { validateRequest } from '../middleware/validateRequest.js'

const router = Router()
const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const hexColorPattern = /^#[0-9a-fA-F]{6}$/
const taskIdRule = (field) =>
  field.custom(
    (taskId) =>
      mongoose.isValidObjectId(taskId) || Boolean(parseVirtualTaskId(taskId)),
  )
    .withMessage('Task ID must be valid.')

function isDateKey(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false

  const parsedDate = new Date(`${value}T00:00:00.000Z`)
  return (
    !Number.isNaN(parsedDate.getTime()) &&
    parsedDate.toISOString().slice(0, 10) === value
  )
}

function isValidTimeZone(value) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value })
    return true
  } catch {
    return false
  }
}

const reminderFields = [
  body('reminderAt')
    .optional({ nullable: true })
    .isISO8601({ strict: true, strictSeparator: true })
    .withMessage('Reminder must be a valid ISO date-time.'),
  body('reminderTimeZone')
    .optional({ nullable: true })
    .isString()
    .isLength({ max: 64 })
    .custom(isValidTimeZone)
    .withMessage('Reminder time zone must be valid.'),
  body()
    .custom((bodyValue) => {
      if (!Object.hasOwn(bodyValue, 'reminderAt')) return true
      if (!bodyValue.reminderAt) return true
      return isValidTimeZone(bodyValue.reminderTimeZone)
    })
    .withMessage('A valid reminder time zone is required with a reminder.'),
]

const dateQuery = query('date')
  .optional()
  .custom(isDateKey)
  .withMessage('Date must be a valid YYYY-MM-DD value.')

const listIdsRules = [
  body('listIds')
    .optional()
    .isArray({ max: 20 })
    .withMessage('A task can belong to at most 20 lists.'),
  body('listIds.*')
    .optional()
    .isMongoId()
    .withMessage('Each list ID must be valid.'),
]

const repeatRules = body('repeat')
  .optional({ nullable: true })
  .isObject()
  .withMessage('Repeat settings must be an object.')
const repeatFieldRules = [
  body('repeat.frequency')
    .if(body('repeat').isObject())
    .isIn(['daily', 'weekly', 'monthly', 'Daily', 'Weekly', 'Monthly'])
    .withMessage('Repeat frequency must be daily, weekly, or monthly.'),
  body('repeat.days')
    .optional()
    .isArray({ max: 7 })
    .withMessage('Repeat days must be an array of weekdays.'),
  body('repeat')
    .if(body('repeat').isObject())
    .custom(
      (repeat) =>
        typeof repeat.frequency !== 'string' ||
        repeat.frequency.toLowerCase() !== 'weekly' ||
        (Array.isArray(repeat.days) &&
          repeat.days.length > 0 &&
          new Set(repeat.days).size === repeat.days.length),
    )
    .withMessage('Select at least one unique weekday for weekly repeats.'),
  body('repeat.days.*')
    .optional()
    .isIn(weekdays)
    .withMessage('Repeat day must be a valid weekday.'),
]

router.use(authMiddleware)

router.get('/summary', dateQuery, validateRequest, getTaskSummary)
router.get(
  '/reminders',
  query('from')
    .isISO8601({ strict: true, strictSeparator: true })
    .withMessage('Reminder range start must be a valid ISO date-time.'),
  query('to')
    .isISO8601({ strict: true, strictSeparator: true })
    .withMessage('Reminder range end must be a valid ISO date-time.'),
  query('to')
    .custom((to, { req }) => {
      const rangeMs = new Date(to).getTime() - new Date(req.query.from).getTime()
      return Number.isFinite(rangeMs) && rangeMs > 0 && rangeMs <= 8 * 24 * 60 * 60 * 1000
    })
    .withMessage('Reminder range must be after its start and no longer than eight days.'),
  validateRequest,
  getUpcomingReminders,
)
router.get(
  '/',
  dateQuery,
  query('listId').optional().isMongoId().withMessage('List ID must be valid.'),
  query('completed')
    .optional()
    .isBoolean()
    .withMessage('Completed must be true or false.'),
  query('cursor')
    .optional()
    .isString()
    .isLength({ max: 512 })
    .matches(/^[A-Za-z0-9_-]+$/)
    .withMessage('Task cursor is invalid.'),
  validateRequest,
  getTasks,
)
router.post(
  '/',
  body('title')
    .isString()
    .withMessage('Task title is required.')
    .trim()
    .notEmpty()
    .withMessage('Task title is required.')
    .isLength({ max: 120 })
    .withMessage('Task title must be 120 characters or fewer.'),
  body('description')
    .optional()
    .isString()
    .withMessage('Task description must be text.')
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Task description must be 2000 characters or fewer.'),
  body('color')
    .optional()
    .matches(hexColorPattern)
    .withMessage('Task color must be a six-digit hex color.'),
  body('dueDate')
    .isString()
    .custom(isDateKey)
    .withMessage('Due date must be a valid YYYY-MM-DD value.'),
  ...listIdsRules,
  ...reminderFields,
  repeatRules,
  ...repeatFieldRules,
  validateRequest,
  createTask,
)
router.get(
  '/:id',
  taskIdRule(param('id')),
  validateRequest,
  getTask,
)
router.patch(
  '/:id',
  taskIdRule(param('id')),
  body('title')
    .optional()
    .isString()
    .withMessage('Task title must be text.')
    .trim()
    .notEmpty()
    .withMessage('Task title cannot be empty.')
    .isLength({ max: 120 })
    .withMessage('Task title must be 120 characters or fewer.'),
  body('description')
    .optional()
    .isString()
    .withMessage('Task description must be text.')
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Task description must be 2000 characters or fewer.'),
  body('color')
    .optional()
    .matches(hexColorPattern)
    .withMessage('Task color must be a six-digit hex color.'),
  body('completed')
    .optional()
    .isBoolean({ strict: true })
    .withMessage('Completed must be a boolean.'),
  body('dueDate')
    .optional()
    .isString()
    .custom(isDateKey)
    .withMessage('Due date must be a valid YYYY-MM-DD value.'),
  body('sortOrder')
    .optional()
    .isInt({ min: 0, max: 1000000000 })
    .withMessage('Sort order must be a non-negative integer.')
    .toInt(),
  ...listIdsRules,
  ...reminderFields,
  repeatRules,
  ...repeatFieldRules,
  body().custom(
    (bodyValue) =>
      bodyValue && typeof bodyValue === 'object' && Object.keys(bodyValue).length > 0,
  )
    .withMessage('No task fields were provided.'),
  validateRequest,
  updateTask,
)
router.delete(
  '/:id',
  taskIdRule(param('id')),
  validateRequest,
  deleteTask,
)

export default router
