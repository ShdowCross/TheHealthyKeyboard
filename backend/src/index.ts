import cors from 'cors'
import express, { type NextFunction, type Request, type Response } from 'express'
import { createAnalyzeRouter, analyzeErrorHandler } from './analyze.js'
import { loadConfig } from './config.js'

export function createApp() {
  const config = loadConfig()
  const app = express()

  app.use(
    cors({
      origin: 'http://localhost:5173',
    }),
  )

  app.get('/health', (_request, response) => {
    response.json({ status: 'ok' })
  })

  app.use('/api', createAnalyzeRouter({ config }))
  app.use(analyzeErrorHandler)
  app.use((_error: Error, _request: Request, response: Response, _next: NextFunction) => {
    response.status(500).json({
      error: 'internal_error',
      message: 'Unexpected backend error.',
    })
  })

  return { app, config }
}

if (process.env.NODE_ENV !== 'test') {
  const { app, config } = createApp()
  app.listen(config.port, () => {
    console.log(`Keyboard Health Check backend listening on http://localhost:${config.port}`)
  })
}
