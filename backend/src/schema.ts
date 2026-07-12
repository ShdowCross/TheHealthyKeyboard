import { z } from 'zod'

export const boundingBoxSchema = z
  .object({
    x: z.number().min(0).max(1),
    y: z.number().min(0).max(1),
    width: z.number().positive().max(1),
    height: z.number().positive().max(1),
  })

const detectionBoundingBoxSchema = boundingBoxSchema.superRefine((box, ctx) => {
  if (box.width > 0.28 || box.height > 0.22) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'detection bounding boxes must be tight local regions, not broad keyboard areas',
    })
  }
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
    assessment: z.object({
      contamination_level: z.enum(['None', 'Light', 'Moderate', 'Heavy']),
      estimated_cleaning_time_minutes: z.number().int().min(0),
      overall_recommendation: z.string(),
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
          'foreign_object',
        ]),
        confidence: z.number().min(0).max(1),
        severity: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
        visibility: z.enum(['clear', 'partial', 'ambiguous']),
        cleaning_method: z.string().min(1),
        reason: z.string().min(1),
        evidence: z.string().min(1),
        bounding_box: detectionBoundingBoxSchema,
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

      const keyboard = analysis.keyboard.bounding_box
      const box = detection.bounding_box
      const outsideKeyboard =
        box.x < keyboard.x ||
        box.y < keyboard.y ||
        box.x + box.width > keyboard.x + keyboard.width ||
        box.y + box.height > keyboard.y + keyboard.height

      if (analysis.keyboard.detected && outsideKeyboard) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'detection bounding boxes must remain inside the keyboard bounding box',
          path: ['detections', index, 'bounding_box'],
        })
      }
    })
  })

export const analysisJsonSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['image_quality', 'keyboard', 'assessment', 'summary', 'detections'],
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
    assessment: {
      type: 'object',
      additionalProperties: false,
      required: [
        'contamination_level',
        'estimated_cleaning_time_minutes',
        'overall_recommendation',
      ],
      properties: {
        contamination_level: {
          type: 'string',
          enum: ['None', 'Light', 'Moderate', 'Heavy'],
        },
        estimated_cleaning_time_minutes: {
          type: 'integer',
          minimum: 0,
        },
        overall_recommendation: { type: 'string' },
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
          'visibility',
          'cleaning_method',
          'reason',
          'evidence',
          'bounding_box',
        ],
        properties: {
          id: { type: 'string' },
          category: {
            type: 'string',
            enum: [
              'loose_debris',
              'fibres',
              'surface_residue',
              'sticky_contamination',
              'foreign_object',
            ],
          },
          confidence: { type: 'number', minimum: 0, maximum: 1 },
          severity: { type: 'integer', enum: [1, 2, 3, 4] },
          visibility: { type: 'string', enum: ['clear', 'partial', 'ambiguous'] },
          cleaning_method: { type: 'string' },
          reason: { type: 'string' },
          evidence: { type: 'string' },
          bounding_box: { $ref: '#/$defs/DetectionBoundingBox' },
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
    DetectionBoundingBox: {
      type: 'object',
      additionalProperties: false,
      required: ['x', 'y', 'width', 'height'],
      properties: {
        x: { type: 'number', minimum: 0, maximum: 1 },
        y: { type: 'number', minimum: 0, maximum: 1 },
        width: { type: 'number', exclusiveMinimum: 0, maximum: 0.28 },
        height: { type: 'number', exclusiveMinimum: 0, maximum: 0.22 },
      },
    },
  },
} as const

export type AnalysisResponse = z.infer<typeof analysisResponseSchema>
