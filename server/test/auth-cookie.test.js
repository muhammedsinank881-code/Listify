import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import jwt from 'jsonwebtoken'

process.env.JWT_SECRET = 'auth-cookie-test-jwt-secret-at-least-32'
process.env.CSRF_SECRET = 'auth-cookie-test-csrf-secret-at-least-32'
process.env.NODE_ENV = 'production'
process.env.CLIENT_URL = 'https://listify-phi-two.vercel.app'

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

test('cross-origin CSRF and auth cookies support login and /auth/me', async () => {
  const apiUrl = `http://127.0.0.1:${server.address().port}/api`
  const csrfResponse = await fetch(`${apiUrl}/csrf-token`, {
    headers: { Origin: process.env.CLIENT_URL },
  })
  assert.equal(csrfResponse.status, 200)
  assert.equal(
    csrfResponse.headers.get('access-control-allow-origin'),
    process.env.CLIENT_URL,
  )
  assert.equal(csrfResponse.headers.get('access-control-allow-credentials'), 'true')

  const { csrfToken } = await csrfResponse.json()
  const csrfSetCookies = csrfResponse.headers.getSetCookie()
  const csrfSessionCookie = csrfSetCookies.find((cookie) =>
    cookie.startsWith('csrf-session='),
  )
  const csrfTokenCookie = csrfSetCookies.find((cookie) =>
    cookie.startsWith('csrf-token='),
  )
  assert.ok(csrfSessionCookie, 'CSRF session cookie should be set')
  assert.ok(csrfTokenCookie, 'CSRF token cookie should be set')
  for (const cookie of [csrfSessionCookie, csrfTokenCookie]) {
    assert.match(cookie, /;\s*Secure(?:;|$)/i)
    assert.match(cookie, /;\s*HttpOnly(?:;|$)/i)
    assert.match(cookie, /;\s*SameSite=None(?:;|$)/i)
  }

  const csrfCookies = csrfSetCookies
    .map((cookie) => cookie.split(';')[0])
    .join('; ')
  const loginResponse = await fetch(`${apiUrl}/auth/login`, {
    method: 'POST',
    headers: {
      Cookie: csrfCookies,
      'Content-Type': 'application/json',
      Origin: process.env.CLIENT_URL,
      'x-csrf-token': csrfToken,
    },
    body: JSON.stringify({ email: user.email, password }),
  })

  assert.equal(loginResponse.status, 200)
  const tokenCookie = loginResponse.headers
    .getSetCookie()
    .find((cookie) => cookie.startsWith('token='))
  assert.ok(tokenCookie, 'login response should set the JWT cookie')
  assert.match(tokenCookie, /;\s*Secure(?:;|$)/i)
  assert.match(tokenCookie, /;\s*HttpOnly(?:;|$)/i)
  assert.match(tokenCookie, /;\s*SameSite=None(?:;|$)/i)

  const token = tokenCookie.split(';')[0].slice('token='.length)
  assert.equal(jwt.verify(token, process.env.JWT_SECRET).sub, userId.toString())

  const meResponse = await fetch(`${apiUrl}/auth/me`, {
    headers: {
      Cookie: `${csrfCookies}; token=${token}`,
      Origin: process.env.CLIENT_URL,
    },
  })
  assert.equal(meResponse.status, 200)
  assert.equal((await meResponse.json()).user.id, userId.toString())
})
