/**
 * This is a API server
 */

import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import path from 'path'
import authRoutes from './routes/auth.js'
import searchRoutes from './routes/search.js'
import { platformConfig } from './config/platforms.js'
import { requireSiteAuth } from './services/siteAuth.js'

// load env
dotenv.config()

const app: express.Application = express()

app.set('trust proxy', 'loopback')
app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))
app.use(
  platformConfig.xiaohongshu.assetsPublicPath,
  requireSiteAuth,
  express.static(path.resolve(platformConfig.xiaohongshu.assetsDir)),
)

/**
 * API Routes
 */
app.use('/api/auth', authRoutes)
app.use('/api/search', searchRoutes)

/**
 * health
 */
app.use(
  '/api/health',
  (_req: Request, res: Response): void => {
    res.status(200).json({
      success: true,
      message: 'ok',
    })
  },
)

/**
 * error handler middleware
 */
app.use((_error: Error, _req: Request, res: Response, _next: NextFunction) => {
  res.status(500).json({
    success: false,
    error: 'Server internal error',
  })
})

/**
 * 404 handler
 */
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'API not found',
  })
})

export default app
