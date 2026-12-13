import { randomUUID } from 'node:crypto'
import { doubleCsrf } from 'csrf-csrf'

const csrfSessionCookieName = 'csrf-session'
const isProduction = process.env.NODE_ENV === 'production'
const csrfCookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? 'none' : 'strict',
  path: '/',
}

const {
  doubleCsrfProtection,
  generateCsrfToken,
} = doubleCsrf({
  getSecret: () => {
    const secret = process.env.CSRF_SECRET || process.env.JWT_SECRET
    if (!secret) throw new Error('CSRF_SECRET or JWT_SECRET must be configured.')
    return secret
  },
  getSessionIdentifier: (req) =>
    req.cookies?.[csrfSessionCookieName] || 'missing-csrf-session',
  cookieName: 'csrf-token',
  cookieOptions: csrfCookieOptions,
  getCsrfTokenFromRequest: (req) => req.get('x-csrf-token'),
  ignoredMethods: ['GET', 'HEAD', 'OPTIONS'],
})

export { doubleCsrfProtection }

export function issueCsrfToken(req, res) {
  req.cookies ||= {}

  if (!req.cookies[csrfSessionCookieName]) {
    req.cookies[csrfSessionCookieName] = randomUUID()
    res.cookie(csrfSessionCookieName, req.cookies[csrfSessionCookieName], {
      ...csrfCookieOptions,
      maxAge: 30 * 24 * 60 * 60 * 1000,
    })
  }

  const csrfToken = generateCsrfToken(req, res)
  return res.status(200).json({ csrfToken })
}
