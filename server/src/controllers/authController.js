import { randomUUID } from 'node:crypto'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import AuthSession from '../models/AuthSession.js'
import User from '../models/User.js'

const tokenLifetimeSeconds = 7 * 24 * 60 * 60

function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    path: '/',
  }
}

async function createSession(user, res) {
  const secret = process.env.JWT_SECRET
  if (!secret) throw new Error('JWT_SECRET is not configured.')

  const userId = user._id?.toString() || user.id
  if (!userId) throw new Error('Cannot create a session without a user ID.')

  const tokenId = randomUUID()
  const token = jwt.sign({ sub: userId, jti: tokenId }, secret, {
    expiresIn: tokenLifetimeSeconds,
  })

  await AuthSession.create({
    userId: user._id || userId,
    tokenId,
    expiresAt: new Date(Date.now() + tokenLifetimeSeconds * 1000),
  })

  res.cookie('token', token, {
    ...cookieOptions(),
    maxAge: tokenLifetimeSeconds * 1000,
  })
}

function publicUser(user) {
  return {
    id: (user._id || user.id).toString(),
    name: user.name,
    email: user.email,
  }
}

export async function register(req, res) {
  const name = req.body.name.trim()
  const email = req.body.email.trim().toLowerCase()
  const passwordHash = await bcrypt.hash(req.body.password, 12)
  let user

  try {
    user = await User.create({ name, email, passwordHash })
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'An account with this email already exists.',
      })
    }

    throw error
  }

  await createSession(user, res)
  return res.status(201).json({ user: publicUser(user) })
}

export async function login(req, res) {
  const email = req.body.email.trim().toLowerCase()
  const user = await User.findOne({ email })
    .select('_id name email +passwordHash')
    .lean()
  const passwordMatches =
    user && (await bcrypt.compare(req.body.password, user.passwordHash))

  if (!passwordMatches) {
    return res.status(401).json({ message: 'Invalid email or password.' })
  }

  await createSession(user, res)
  return res.status(200).json({ user: publicUser(user) })
}

export async function getCurrentUser(req, res) {
  const user = await User.findById(req.user.sub)
    .select('_id name email')
    .lean()

  if (!user) {
    res.clearCookie('token', cookieOptions())
    return res.status(401).json({ message: 'Session is no longer valid.' })
  }

  return res.status(200).json({ user: publicUser(user) })
}

export async function logout(req, res) {
  await AuthSession.deleteOne({
    tokenId: req.user.jti,
    userId: req.user.sub,
  })
  res.clearCookie('token', cookieOptions())
  return res.status(200).json({ message: 'Signed out successfully.' })
}
