import 'dotenv/config'
import app from './app.js'
import { connectDB } from './config/db.js'
import AuthSession from './models/AuthSession.js'
import List from './models/List.js'
import Task from './models/Task.js'
import User from './models/User.js'
import { seedDemoUser } from './services/seedDemoUser.js'

const port = process.env.PORT || 5000

async function startServer() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI must be configured.')
  }
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET must be configured.')
  }
  if (process.env.NODE_ENV === 'production') {
    if (!process.env.CSRF_SECRET || process.env.CSRF_SECRET.length < 32) {
      throw new Error('Production requires a CSRF_SECRET of at least 32 characters.')
    }
    if (!process.env.CLIENT_URL) {
      throw new Error('CLIENT_URL must be configured in production.')
    }
  }
  if (process.env.SEED_DEMO_USER === 'true' && process.env.NODE_ENV !== 'development') {
    throw new Error('Demo user seeding is only allowed in development.')
  }

  await connectDB()
  await Promise.all([
    AuthSession.init(),
    List.init(),
    Task.init(),
    User.init(),
  ])

  if (process.env.SEED_DEMO_USER === 'true') {
    await seedDemoUser()
  }

  app.listen(port, () => {
    console.log(`Listify API listening on port ${port}.`)
  })
}

startServer().catch((error) => {
  console.error('Failed to start Listify API:', error)
  process.exitCode = 1
})
