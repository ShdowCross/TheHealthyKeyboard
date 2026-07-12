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

export interface AppConfig {
  openaiApiKey: string
  openaiModel: string
  maxImageBytes: number
  openaiTimeoutMs: number
  port: number
}
