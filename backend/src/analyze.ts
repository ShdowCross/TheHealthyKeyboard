import type { NextFunction, Request, Response, Router } from 'express'
import { Router as createRouter } from 'express'
import multer from 'multer'
import OpenAI from 'openai'
import { keyboardHealthPrompt } from './prompt.js'
import { analysisJsonSchema, analysisResponseSchema, boundingBoxSchema } from './schema.js'
import type { AnalysisResponse, AppConfig, BoundingBox } from './types.js'

const supportedMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])

interface AnalyzeDependencies {
  config: AppConfig
  openai?: Pick<OpenAI, 'responses'>
}

interface ApiError extends Error {
  status?: number
  code?: string
}

function apiError(status: number, code: string, message: string): ApiError {
  const error = new Error(message) as ApiError
  error.status = status
  error.code = code
  return error
}

function imageToDataUrl(file: Express.Multer.File): string {
  return `data:${file.mimetype};base64,${file.buffer.toString('base64')}`
}

function parseKeyboardBox(value: unknown): BoundingBox | null {
  if (typeof value !== 'string' || value.length === 0) {
    return null
  }

  try {
    const parsed = JSON.parse(value)
    const result = boundingBoxSchema.safeParse(parsed)
    return result.success ? result.data : null
  } catch {
    return null
  }
}

function buildPrompt(keyboardBox: BoundingBox | null): string {
  if (!keyboardBox) {
    return keyboardHealthPrompt
  }

  return `${keyboardHealthPrompt}

The user adjusted the visible keyboard boundary before analysis. Treat this normalized box as strong guidance for the keyboard location:
${JSON.stringify(keyboardBox)}

Still verify image usability and keyboard detection. If the selected box does not contain a keyboard, set keyboard.detected to false and explain the issue.`
}

function parseOpenAIJson(text: string): AnalysisResponse {
  let parsed: unknown

  try {
    parsed = JSON.parse(text)
  } catch {
    throw apiError(502, 'invalid_ai_json', 'OpenAI returned invalid JSON.')
  }

  const result = analysisResponseSchema.safeParse(parsed)
  if (!result.success) {
    throw apiError(502, 'invalid_ai_response', 'OpenAI returned a response outside the expected contract.')
  }

  return result.data
}

function getResponseText(response: unknown): string {
  if (
    response &&
    typeof response === 'object' &&
    'output_text' in response &&
    typeof response.output_text === 'string'
  ) {
    return response.output_text
  }

  return ''
}

export function createAnalyzeRouter({ config, openai }: AnalyzeDependencies): Router {
  const router = createRouter()
  const client =
    openai ??
    new OpenAI({
      apiKey: config.openaiApiKey,
      timeout: config.openaiTimeoutMs,
    })

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: config.maxImageBytes,
      files: 1,
    },
    fileFilter: (_request, file, callback) => {
      if (!supportedMimeTypes.has(file.mimetype)) {
        callback(apiError(400, 'unsupported_file', 'Please upload a JPEG, PNG, or WebP image.'))
        return
      }

      callback(null, true)
    },
  })

  router.post(
    '/analyze',
    upload.single('image'),
    async (request: Request, response: Response, next: NextFunction) => {
      try {
        if (!request.file) {
          throw apiError(400, 'missing_image', 'Please attach an image in the multipart field named image.')
        }

        const keyboardBox = parseKeyboardBox(request.body.keyboard_box)

        const result = await client.responses.create(
          {
            model: config.openaiModel,
            input: [
              {
                role: 'user',
                content: [
                  {
                    type: 'input_text',
                    text: buildPrompt(keyboardBox),
                  },
                  {
                    type: 'input_image',
                    image_url: imageToDataUrl(request.file),
                    detail: 'high',
                  },
                ],
              },
            ],
            text: {
              format: {
                type: 'json_schema',
                name: 'keyboard_health_analysis',
                schema: analysisJsonSchema,
                strict: true,
              },
            },
          },
          {
            timeout: config.openaiTimeoutMs,
          },
        )

        const text = getResponseText(result)
        if (!text) {
          throw apiError(502, 'empty_ai_response', 'OpenAI returned an empty response.')
        }

        response.json(parseOpenAIJson(text))
      } catch (error) {
        next(error)
      }
    },
  )

  return router
}

export function analyzeErrorHandler(error: ApiError, _request: Request, response: Response, next: NextFunction) {
  if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
    response.status(413).json({
      error: 'payload_too_large',
      message: 'The selected image exceeds the configured upload size limit.',
    })
    return
  }

  if (error.status) {
    response.status(error.status).json({
      error: error.code ?? 'request_error',
      message: error.message,
    })
    return
  }

  if (error.name === 'APIConnectionTimeoutError' || error.name === 'TimeoutError') {
    response.status(502).json({
      error: 'ai_timeout',
      message: 'OpenAI analysis timed out. Try a smaller image or retry shortly.',
    })
    return
  }

  if (error.name?.startsWith('API')) {
    response.status(502).json({
      error: 'ai_response_failure',
      message: 'OpenAI analysis failed. Try again shortly.',
    })
    return
  }

  next(error)
}
