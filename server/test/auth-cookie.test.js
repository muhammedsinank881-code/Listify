import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import jwt from 'jsonwebtoken'

process.env.JWT_SECRET = 'auth-cookie-test-jwt-secret'
process.env.CSRF_SECRET = 'auth-cookie-test-csrf-secret'
process.env.NODE_ENV = 'test'
process.env.CLIENT_URL = 'http://127.0.0.1:5173'

const [{ default: app }, { default: User }, { default: AuthSession }] =
  await Promise.all([
    import('../src/app.js'),
    import('../src/models/User.js'),
    import('../src/models/AuthSession.js'),
  ])

const userId = new mongoose.Types.ObjectId()
const password = 'TestPassword123!'
const passwordHash = await bcrypt.hash(password, 4)
const user = {
  _id: userId,
  name: 'Cookie Regression',
  email: 'cookie-regression@example.test',
  passwordHash,
}

User.findOne = () => ({
  select() {
    return this
  },
  lean: async () => ({ ...user }),
})
User.findById = () => ({
  select() {
    return this
  },
  lean: async () => ({
    _id: userId,
    name: user.name,
    email: user.email,
  }),
})
AuthSession.create = async () => ({})
AuthSession.findOne = () => ({
  select() {
    return this
  },
  lean: async () => ({ _id: new mongoose.Types.ObjectId() }),
})

const server = app.listen(0, '127.0.0.1')
await new Promise((resolve) => server.once('listening', resolve))
after(
  () =>
    new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    ),
)

test('login sets a valid JWT cookie accepted by /auth/me', async () => {
  const apiUrl = `http://127.0.0.1:${server.address().port}/api`
  const csrfResponse = await fetch(`${apiUrl}/csrf-token`)
  assert.equal(csrfResponse.status, 200)

  const { csrfToken } = await csrfResponse.json()
  const csrfCookies = csrfResponse.headers
    .getSetCookie()
    .map((cookie) => cookie.split(';')[0])
    .join('; ')
  const loginResponse = await fetch(`${apiUrl}/auth/login`, {
    method: 'POST',
    headers: {
      Cookie: csrfCookies,
      'Content-Type': 'application/json',
      'x-csrf-token': csrfToken,
    },
    body: JSON.stringify({ email: user.email, password }),
  })

  assert.equal(loginResponse.status, 200)
  const tokenCookie = loginResponse.headers
    .getSetCookie()
    .find((cookie) => cookie.startsWith('token='))
  assert.ok(tokenCookie, 'login response should set the JWT cookie')

  const token = tokenCookie.split(';')[0].slice('token='.length)
  assert.equal(jwt.verify(token, process.env.JWT_SECRET).sub, userId.toString())

  const meResponse = await fetch(`${apiUrl}/auth/me`, {
    headers: { Cookie: `${csrfCookies}; token=${token}` },
  })
  assert.equal(meResponse.status, 200)
  assert.equal((await meResponse.json()).user.id, userId.toString())
})
