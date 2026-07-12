export type ContaminationCategory =
  | 'loose_debris'
  | 'fibres'
  | 'surface_residue'
  | 'sticky_contamination'
  | 'foreign_object'

export type DetectionVisibility = 'clear' | 'partial' | 'ambiguous'

export type ContaminationLevel = 'None' | 'Light' | 'Moderate' | 'Heavy'

export interface BoundingBox {
  x: number
  y: number
  width: number
  height: number
}

export interface Detection {
  id: string
  category: ContaminationCategory
  confidence: number
  severity: 1 | 2 | 3 | 4
  visibility: DetectionVisibility
  cleaning_target: string
  cleaning_method: string
  reason: string
  evidence: string
  bounding_box: BoundingBox
}

export interface AnalysisResponse {
  image_quality: {
    usable: boolean
    flash_detected: boolean
    notes: string
  }
  keyboard: {
    detected: boolean
    confidence: number
    orientation: 'landscape' | 'portrait'
    coverage_percent: number
    bounding_box: BoundingBox
  }
  assessment: {
    contamination_level: ContaminationLevel
    estimated_cleaning_time_minutes: number
    overall_recommendation: string
  }
  summary: string[]
  detections: Detection[]
}

export const categoryWeights: Record<ContaminationCategory, number> = {
  loose_debris: 1,
  fibres: 2,
  surface_residue: 3,
  sticky_contamination: 4,
  foreign_object: 2,
}

export const categoryLabels: Record<ContaminationCategory, string> = {
  loose_debris: 'Loose debris',
  fibres: 'Fibres',
  surface_residue: 'Surface residue',
  sticky_contamination: 'Sticky contamination',
  foreign_object: 'Foreign object',
}

export const categoryCleaningMinutes: Record<ContaminationCategory, number> = {
  loose_debris: 1,
  fibres: 1,
  surface_residue: 1,
  sticky_contamination: 2,
  foreign_object: 1,
}

export function calculateHealthScore(detections: Detection[]): number {
  const contaminationPoints = detections.reduce(
    (total, detection) =>
      total + categoryWeights[detection.category] * detection.severity,
    0,
  )

  return Math.max(0, 100 - contaminationPoints * 2)
}

export function calculateEstimatedCleaningMinutes(detections: Detection[]): number {
  const categories = new Set(detections.map((detection) => detection.category))

  return Array.from(categories).reduce(
    (total, category) => total + categoryCleaningMinutes[category],
    0,
  )
}

export function getHealthLabel(score: number): string {
  if (score >= 90) return 'Excellent'
  if (score >= 75) return 'Good'
  if (score >= 50) return 'Needs Cleaning'
  if (score >= 25) return 'Poor'
  return 'Critical'
}
