import { z } from 'zod'

const boundingBoxSchema = z
  .object({
    x: z.number().min(0).max(1),
    y: z.number().min(0).max(1),
    width: z.number().positive().max(1),
    height: z.number().positive().max(1),
  })
  .superRefine((box, ctx) => {
    if (box.x + box.width > 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'bounding_box x + width must be <= 1.0',
        path: ['width'],
      })
    }

    if (box.y + box.height > 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'bounding_box y + height must be <= 1.0',
        path: ['height'],
      })
    }
  })

export const analysisResponseSchema = z
  .object({
    image_quality: z.object({
      usable: z.boolean(),
      flash_detected: z.boolean(),
      notes: z.string(),
    }),
    keyboard: z.object({
      detected: z.boolean(),
      confidence: z.number().min(0).max(1),
      orientation: z.enum(['landscape', 'portrait']),
      coverage_percent: z.number().min(0).max(100),
      bounding_box: boundingBoxSchema,
    }),
    summary: z.array(z.string()),
    detections: z.array(
      z.object({
        id: z.string().min(1),
        category: z.enum([
          'loose_debris',
          'fibres',
          'surface_residue',
          'sticky_contamination',
        ]),
        confidence: z.number().min(0).max(1),
        severity: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
        cleaning_method: z.string().min(1),
        description: z.string().min(1),
        bounding_box: boundingBoxSchema,
      }),
    ),
  })
  .superRefine((analysis, ctx) => {
    if (!analysis.keyboard.detected && analysis.detections.length > 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'detections must be empty when keyboard.detected is false',
        path: ['detections'],
      })
    }

    const ids = new Set<string>()
    analysis.detections.forEach((detection, index) => {
      if (ids.has(detection.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'detection ids must be unique',
          path: ['detections', index, 'id'],
        })
      }
      ids.add(detection.id)
    })
  })

export const analysisJsonSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['image_quality', 'keyboard', 'summary', 'detections'],
  properties: {
    image_quality: {
      type: 'object',
      additionalProperties: false,
      required: ['usable', 'flash_detected', 'notes'],
      properties: {
        usable: { type: 'boolean' },
        flash_detected: { type: 'boolean' },
        notes: { type: 'string' },
      },
    },
    keyboard: {
      type: 'object',
      additionalProperties: false,
      required: ['detected', 'confidence', 'orientation', 'coverage_percent', 'bounding_box'],
      properties: {
        detected: { type: 'boolean' },
        confidence: { type: 'number', minimum: 0, maximum: 1 },
        orientation: { type: 'string', enum: ['landscape', 'portrait'] },
        coverage_percent: { type: 'number', minimum: 0, maximum: 100 },
        bounding_box: { $ref: '#/$defs/BoundingBox' },
      },
    },
    summary: {
      type: 'array',
      items: { type: 'string' },
    },
    detections: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: [
          'id',
          'category',
          'confidence',
          'severity',
          'cleaning_method',
          'description',
          'bounding_box',
        ],
        properties: {
          id: { type: 'string' },
          category: {
            type: 'string',
            enum: ['loose_debris', 'fibres', 'surface_residue', 'sticky_contamination'],
          },
          confidence: { type: 'number', minimum: 0, maximum: 1 },
          severity: { type: 'integer', enum: [1, 2, 3, 4] },
          cleaning_method: { type: 'string' },
          description: { type: 'string' },
          bounding_box: { $ref: '#/$defs/BoundingBox' },
        },
      },
    },
  },
  $defs: {
    BoundingBox: {
      type: 'object',
      additionalProperties: false,
      required: ['x', 'y', 'width', 'height'],
      properties: {
        x: { type: 'number', minimum: 0, maximum: 1 },
        y: { type: 'number', minimum: 0, maximum: 1 },
        width: { type: 'number', exclusiveMinimum: 0, maximum: 1 },
        height: { type: 'number', exclusiveMinimum: 0, maximum: 1 },
      },
    },
  },
} as const

export type AnalysisResponse = z.infer<typeof analysisResponseSchema>
