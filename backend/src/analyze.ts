import type { NextFunction, Request, Response, Router } from 'express'
import { Router as createRouter } from 'express'
import multer from 'multer'
import OpenAI from 'openai'
import { keyboardHealthPrompt } from './prompt.js'
import { analysisJsonSchema, analysisResponseSchema, boundingBoxSchema } from './schema.js'
import { createInspectionImages, inspectionImageManifest } from './tiles.js'
import type { AnalysisResponse, AppConfig, BoundingBox } from './types.js'

const supportedMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])

interface AnalyzeDependencies {
  config: AppConfig
  openai?: Pick<OpenAI, 'responses'>
}

interface ApiError extends Error {
  status?: number
  code?: string
  details?: unknown
}

function apiError(status: number, code: string, message: string, details?: unknown): ApiError {
  const error = new Error(message) as ApiError
  error.status = status
  error.code = code
  error.details = details
  return error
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

The user adjusted the visible keyboard boundary before analysis. The backend has cropped the image to this normalized original-image box:
${JSON.stringify(keyboardBox)}

You will only receive images cropped from inside this boundary. Do not analyze or mention anything outside the provided crop images.`
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function normalizeBox(box: BoundingBox): BoundingBox {
  const x = clamp(box.x, 0, 1)
  const y = clamp(box.y, 0, 1)
  const width = clamp(box.width, 0, 1 - x)
  const height = clamp(box.height, 0, 1 - y)

  return { x, y, width, height }
}

function normalizeCandidateResponse(value: unknown): unknown {
  if (!value || typeof value !== 'object') {
    return value
  }

  const candidate = value as {
    keyboard?: { bounding_box?: BoundingBox }
    detections?: Array<{ bounding_box?: BoundingBox }>
  }

  if (candidate.keyboard?.bounding_box) {
    candidate.keyboard.bounding_box = normalizeBox(candidate.keyboard.bounding_box)
  }

  if (Array.isArray(candidate.detections)) {
    candidate.detections = candidate.detections.map((detection) => ({
      ...detection,
      bounding_box: detection.bounding_box ? normalizeBox(detection.bounding_box) : detection.bounding_box,
    }))
  }

  return candidate
}

function remapBoxFromCrop(box: BoundingBox, keyboardBox: BoundingBox): BoundingBox {
  return normalizeBox({
    x: keyboardBox.x + box.x * keyboardBox.width,
    y: keyboardBox.y + box.y * keyboardBox.height,
    width: box.width * keyboardBox.width,
    height: box.height * keyboardBox.height,
  })
}

function remapAnalysisFromCrop(analysis: AnalysisResponse, keyboardBox: BoundingBox): AnalysisResponse {
  return {
    ...analysis,
    keyboard: {
      ...analysis.keyboard,
      bounding_box: keyboardBox,
    },
    detections: analysis.detections.map((detection) => ({
      ...detection,
      bounding_box: remapBoxFromCrop(detection.bounding_box, keyboardBox),
    })),
  }
}

function parseOpenAIJson(text: string): AnalysisResponse {
  let parsed: unknown

  try {
    parsed = JSON.parse(text)
  } catch {
    throw apiError(502, 'invalid_ai_json', 'OpenAI returned invalid JSON.')
  }

  const normalized = normalizeCandidateResponse(parsed)
  const result = analysisResponseSchema.safeParse(normalized)
  if (!result.success) {
    throw apiError(502, 'invalid_ai_response', 'OpenAI returned a response outside the expected contract.', {
      issues: result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
      returned: normalized,
    })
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

        const inspectionImageSet = await createInspectionImages(request.file, keyboardBox)
        const prompt = `${buildPrompt(keyboardBox)}

You are receiving only cropped images from inside the selected keyboard boundary:
${inspectionImageManifest(inspectionImageSet.images)}

Use keyboard_crop for overall context and tile images for fine detail. All returned keyboard.bounding_box and detection bounding_box values must be normalized to the keyboard_crop image coordinate system, where the full keyboard_crop image is x=0, y=0, width=1, height=1. The backend will remap these crop-local coordinates to the original image.`

        const imageInputs = inspectionImageSet.images.map((image) => ({
          type: 'input_image' as const,
          image_url: image.imageUrl,
          detail: 'high' as const,
        }))

        const result = await client.responses.create(
          {
            model: config.openaiModel,
            input: [
              {
                role: 'user',
                content: [
                  {
                    type: 'input_text',
                    text: prompt,
                  },
                  ...imageInputs,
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

        response.json(remapAnalysisFromCrop(parseOpenAIJson(text), inspectionImageSet.keyboardBox))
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
      details: error.details ?? null,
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
