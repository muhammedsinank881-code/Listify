import mongoose from 'mongoose'
import List from '../models/List.js'
import Task from '../models/Task.js'

export async function getLists(req, res) {
  const userId = new mongoose.Types.ObjectId(req.user.sub)
  const [lists, counts] = await Promise.all([
    List.find({ userId })
      .select('_id name')
      .sort({ nameKey: 1 })
      .lean(),
    Task.aggregate([
      { $match: { userId } },
      { $unwind: '$listIds' },
      {
        $group: {
          _id: '$listIds',
          taskCount: { $sum: 1 },
        },
      },
    ]).option({ maxTimeMS: 2000 }),
  ])
  const countByListId = new Map(
    counts.map(({ _id, taskCount }) => [_id.toString(), taskCount]),
  )

  return res.status(200).json({
    lists: lists.map((list) => ({
      id: list._id.toString(),
      name: list.name,
      taskCount: countByListId.get(list._id.toString()) || 0,
    })),
  })
}

export async function createList(req, res) {
  const name = req.body.name.trim()
  const nameKey = name.toLowerCase()

  try {
    const list = await List.create({
      userId: req.user.sub,
      name,
      nameKey,
    })

    return res.status(201).json({
      list: { id: list.id, name: list.name, taskCount: 0 },
    })
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'A list with this name already exists.',
      })
    }

    throw error
  }
}
