import { describe, expect, it } from 'vitest'
import {
  calculateEstimatedCleaningMinutes,
  calculateHealthScore,
  getHealthLabel,
  type Detection,
} from '../types/analysis'

const detection = (category: Detection['category'], severity: Detection['severity']): Detection => ({
  id: `${category}-${severity}`,
  category,
  confidence: 0.9,
  severity,
  visibility: 'clear',
  cleaning_target: 'Test target',
  cleaning_method: 'Clean',
  reason: 'Visible contamination detected.',
  evidence: 'A localized visible mark supports this detection.',
  bounding_box: {
    x: 0.1,
    y: 0.1,
    width: 0.2,
    height: 0.2,
  },
})

describe('health scoring', () => {
  it('calculates score from weighted contamination severity', () => {
    expect(
      calculateHealthScore([
        detection('loose_debris', 2),
        detection('surface_residue', 3),
      ]),
    ).toBe(78)
  })

  it('does not return scores below zero', () => {
    const detections = Array.from({ length: 20 }, (_, index) =>
      detection('sticky_contamination', index % 2 === 0 ? 4 : 3),
    )

    expect(calculateHealthScore(detections)).toBe(0)
  })

  it('maps score ranges to labels', () => {
    expect(getHealthLabel(95)).toBe('Excellent')
    expect(getHealthLabel(80)).toBe('Good')
    expect(getHealthLabel(60)).toBe('Needs Cleaning')
    expect(getHealthLabel(30)).toBe('Poor')
    expect(getHealthLabel(10)).toBe('Critical')
  })

  it('estimates cleaning time once per contamination category', () => {
    expect(
      calculateEstimatedCleaningMinutes([
        detection('loose_debris', 1),
        detection('loose_debris', 2),
        detection('surface_residue', 1),
        detection('sticky_contamination', 1),
      ]),
    ).toBe(4)
  })
})
