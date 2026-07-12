import { describe, expect, it } from 'vitest'
import { analysisResponseSchema } from '../src/schema'

const validResponse = {
  image_quality: {
    usable: true,
    flash_detected: false,
    notes: 'Clear photo.',
  },
  keyboard: {
    detected: true,
    confidence: 0.9,
    orientation: 'landscape',
    coverage_percent: 86,
    bounding_box: {
      x: 0.1,
      y: 0.1,
      width: 0.8,
      height: 0.5,
    },
  },
  assessment: {
    contamination_level: 'Light',
    estimated_cleaning_time_minutes: 3,
    overall_recommendation: 'Use compressed air and a soft brush on visible debris.',
  },
  summary: ['Light debris visible.'],
  detections: [
    {
      id: 'det_001',
      category: 'loose_debris',
      confidence: 0.8,
      severity: 2,
      visibility: 'clear',
      cleaning_target: 'Number row gaps',
      cleaning_method: 'Compressed air or soft brush',
      reason: 'Loose debris detected.',
      evidence: 'Small crumbs are visible between keys.',
      bounding_box: {
        x: 0.2,
        y: 0.2,
        width: 0.1,
        height: 0.1,
      },
    },
  ],
}

describe('analysisResponseSchema', () => {
  it('accepts a valid response', () => {
    expect(analysisResponseSchema.safeParse(validResponse).success).toBe(true)
  })

  it('rejects out-of-range bounding boxes', () => {
    const response = structuredClone(validResponse)
    response.detections[0].bounding_box.x = 0.95
    response.detections[0].bounding_box.width = 0.1

    expect(analysisResponseSchema.safeParse(response).success).toBe(false)
  })

  it('requires empty detections when no keyboard is detected', () => {
    const response = structuredClone(validResponse)
    response.keyboard.detected = false

    expect(analysisResponseSchema.safeParse(response).success).toBe(false)
  })

  it('accepts low confidence detections as informational output', () => {
    const response = structuredClone(validResponse)
    response.detections[0].confidence = 0.25

    expect(analysisResponseSchema.safeParse(response).success).toBe(true)
  })

  it('accepts the foreign object category', () => {
    const response = structuredClone(validResponse)
    response.detections[0].category = 'foreign_object'
    response.detections[0].reason = 'Foreign object detected.'
    response.detections[0].evidence = 'A small paper fragment is visible on the keyboard.'
    response.detections[0].cleaning_method = 'Manual removal'

    expect(analysisResponseSchema.safeParse(response).success).toBe(true)
  })

  it('rejects broad target boxes that cover large keyboard areas', () => {
    const response = structuredClone(validResponse)
    response.detections[0].bounding_box.width = 0.4

    expect(analysisResponseSchema.safeParse(response).success).toBe(false)
  })

  it('does not compare detections against a model-narrowed keyboard box in crop mode', () => {
    const response = structuredClone(validResponse)
    response.keyboard.bounding_box.y = 0.3
    response.keyboard.bounding_box.height = 0.4
    response.detections[0].bounding_box.y = 0.1

    expect(analysisResponseSchema.safeParse(response).success).toBe(true)
  })
})
