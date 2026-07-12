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
  summary: ['Light debris visible.'],
  detections: [
    {
      id: 'det_001',
      category: 'loose_debris',
      confidence: 0.8,
      severity: 2,
      cleaning_method: 'Compressed air or soft brush',
      description: 'Small crumbs between keys.',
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
})
