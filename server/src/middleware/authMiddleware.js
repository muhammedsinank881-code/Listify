import jwt from 'jsonwebtoken'
import AuthSession from '../models/AuthSession.js'

export async function authMiddleware(req, res, next) {
  const authorization = req.headers.authorization
  const bearerToken = authorization?.startsWith('Bearer ')
    ? authorization.slice(7)
    : null
  const token = req.cookies?.token || bearerToken

  if (!token) {
    return res.status(401).json({ message: 'Authentication required.' })
  }

  if (!process.env.JWT_SECRET) {
    return next(new Error('JWT_SECRET is not configured.'))
  }

  try {
    const user = jwt.verify(token, process.env.JWT_SECRET)
    if (typeof user.sub !== 'string' || typeof user.jti !== 'string') {
      return res.status(401).json({ message: 'Invalid or expired token.' })
    }

    const session = await AuthSession.findOne({
      tokenId: user.jti,
      userId: user.sub,
    })
      .select('_id')
      .lean()

    if (!session) {
      return res.status(401).json({ message: 'Invalid or expired token.' })
    }

    req.user = user
    return next()
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({ message: 'Invalid or expired token.' })
    }

    return next(error)
  }
}
