import mongoose from 'mongoose'

const repeatSchema = new mongoose.Schema(
  {
    frequency: {
      type: String,
      enum: ['daily', 'weekly', 'monthly'],
      required: true,
    },
    days: {
      type: [String],
      enum: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      default: [],
      validate: [
        {
          validator: (days) => new Set(days).size === days.length,
          message: 'Repeat days must not contain duplicates.',
        },
        {
          validator: function (days) {
            return this.frequency !== 'weekly' || days.length > 0
          },
          message: 'Weekly repeats must include at least one weekday.',
        },
      ],
    },
  },
  { _id: false },
)

const taskSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true,
    },
    seriesId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 120,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 2000,
    },
    color: {
      type: String,
      default: '#d8f6df',
      match: /^#[0-9a-fA-F]{6}$/,
    },
    dueDate: {
      type: Date,
      required: true,
    },
    reminderAt: {
      type: Date,
      default: null,
    },
    reminderTimeZone: {
      type: String,
      default: null,
      validate: {
        validator: (timeZone) => {
          if (!timeZone) return true
          try {
            new Intl.DateTimeFormat('en-US', { timeZone })
            return true
          } catch {
            return false
          }
        },
        message: 'Reminder time zone must be a valid IANA time zone.',
      },
    },
    completed: {
      type: Boolean,
      default: false,
    },
    cancelled: {
      type: Boolean,
      default: false,
    },
    listIds: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'List',
        },
      ],
      default: [],
      validate: [
        {
          validator: (ids) => ids.length <= 20,
          message: 'A task can belong to at most 20 lists.',
        },
        {
          validator: (ids) => new Set(ids.map(String)).size === ids.length,
          message: 'Task list IDs must not contain duplicates.',
        },
      ],
    },
    repeat: {
      type: repeatSchema,
      default: null,
    },
    sortOrder: {
      type: Number,
      default: 0,
      min: 0,
      max: 1000000000,
    },
  },
  {
    timestamps: true,
    strict: 'throw',
  },
)

taskSchema.index(
  { userId: 1, dueDate: 1, sortOrder: 1, _id: 1 },
  { name: 'tasks_by_owner_due_date' },
)
taskSchema.index(
  { userId: 1, listIds: 1, dueDate: 1, sortOrder: 1, _id: 1 },
  { name: 'tasks_by_owner_list_due_date' },
)
taskSchema.index(
  { seriesId: 1, dueDate: 1 },
  {
    unique: true,
    partialFilterExpression: { seriesId: { $type: 'objectId' } },
    name: 'unique_recurring_occurrence_date',
  },
)
taskSchema.index(
  { userId: 1, completed: 1, reminderAt: 1 },
  {
    partialFilterExpression: { reminderAt: { $type: 'date' } },
    name: 'upcoming_task_reminders',
  },
)

const Task = mongoose.models.Task || mongoose.model('Task', taskSchema)

export default Task
