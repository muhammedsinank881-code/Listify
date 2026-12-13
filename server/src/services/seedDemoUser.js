import bcrypt from 'bcryptjs'
import User from '../models/User.js'

export async function seedDemoUser() {
  const name = process.env.DEMO_USER_NAME?.trim()
  const email = process.env.DEMO_USER_EMAIL?.trim().toLowerCase()
  const password = process.env.DEMO_USER_PASSWORD

  if (!name || !email || !password) {
    throw new Error(
      'DEMO_USER_NAME, DEMO_USER_EMAIL, and DEMO_USER_PASSWORD are required to seed the demo account.',
    )
  }

  const existingUser = await User.findOne({ email })
  if (existingUser) {
    console.log(`Demo account is ready: ${email}`)
    return
  }

  const passwordHash = await bcrypt.hash(password, 12)
  await User.create({ name, email, passwordHash })
  console.log(`Demo account created: ${email}`)
}
