import { Router } from 'express'
import { body } from 'express-validator'
import { createList, getLists } from '../controllers/listController.js'
import { authMiddleware } from '../middleware/authMiddleware.js'
import { validateRequest } from '../middleware/validateRequest.js'

const router = Router()

router.use(authMiddleware)
router.get('/', getLists)
router.post(
  '/',
  body('name')
    .isString()
    .withMessage('List name is required.')
    .trim()
    .notEmpty()
    .withMessage('List name is required.')
    .isLength({ max: 64 })
    .withMessage('List name must be 64 characters or fewer.'),
  validateRequest,
  createList,
)

export default router
