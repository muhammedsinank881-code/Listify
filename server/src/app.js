import cors from 'cors'
import cookieParser from 'cookie-parser'
import { rateLimit } from 'express-rate-limit'
import express from 'express'
import helmet from 'helmet'
import authRoutes from './routes/authRoutes.js'
import listRoutes from './routes/listRoutes.js'
import taskRoutes from './routes/taskRoutes.js'
import {
  doubleCsrfProtection,
  issueCsrfToken,
} from './middleware/csrfProtection.js'

const app = express()
app.set('trust proxy', 1)

const corsOptions = {
  origin: (origin, callback) => {
    callback(null, Boolean(origin && process.env.CLIENT_URL && origin === process.env.CLIENT_URL))
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  optionsSuccessStatus: 204,
}

app.use(helmet())
app.use(cors(corsOptions))
app.use(express.json({ limit: '32kb' }))
app.use(cookieParser())

const apiRateLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: 240,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: (req) => req.method === 'OPTIONS',
  message: { message: 'Too many requests. Please try again shortly.' },
})

app.use('/api', apiRateLimit)
app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok', message: 'Listify API is running.' })
})

app.get('/api/csrf-token', issueCsrfToken)
app.use('/api', doubleCsrfProtection)
app.use('/api/auth', authRoutes)
app.use('/api/tasks', taskRoutes)
app.use('/api/lists', listRoutes)

app.use((_req, res) => {
  res.status(404).json({ message: 'Route not found.' })
})

app.use((error, _req, res, _next) => {
  if (error.code === 'EBADCSRFTOKEN' || error.status === 403) {
    return res.status(403).json({
      code: 'CSRF_TOKEN_INVALID',
      message: 'Your security token is invalid or expired. Refresh and retry.',
    })
  }

  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ message: 'The submitted data is invalid.' })
  }

  if (error.code === 11000) {
    return res.status(409).json({ message: 'A record with these values already exists.' })
  }

  const statusCode = error.statusCode || error.status || 500
  if (statusCode >= 500) console.error(error)
  res.status(statusCode).json({
    message: statusCode === 500 ? 'Internal server error.' : error.message,
  })
})

export default app
