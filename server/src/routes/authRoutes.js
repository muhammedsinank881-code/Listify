import { Router } from 'express'
import { body, validationResult } from 'express-validator'
import { rateLimit } from 'express-rate-limit'
import {
  getCurrentUser,
  login,
  logout,
  register,
} from '../controllers/authController.js'
import { authMiddleware } from '../middleware/authMiddleware.js'

const router = Router()
const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many authentication attempts. Try again later.' },
})

function validateAuthRequest(req, res, next) {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: errors.array({ onlyFirstError: true })[0].msg,
    })
  }
  return next()
}

const emailValidator = body('email')
  .isString()
  .withMessage('Enter a valid email address.')
  .trim()
  .isEmail()
  .withMessage('Enter a valid email address.')
  .isLength({ max: 254 })
  .withMessage('Email address is too long.')

const passwordValidator = body('password')
  .isString()
  .withMessage('Password is required.')
  .isLength({ min: 8, max: 128 })
  .withMessage('Password must be between 8 and 128 characters.')

router.post(
  '/register',
  authRateLimit,
  body('name')
    .isString()
    .withMessage('Name is required.')
    .trim()
    .notEmpty()
    .withMessage('Name is required.')
    .isLength({ max: 80 })
    .withMessage('Name must be 80 characters or fewer.'),
  emailValidator,
  passwordValidator,
  validateAuthRequest,
  register,
)
router.post(
  '/login',
  authRateLimit,
  emailValidator,
  passwordValidator,
  validateAuthRequest,
  login,
)
router.post('/logout', authMiddleware, logout)
router.get('/me', authMiddleware, getCurrentUser)

export default router
