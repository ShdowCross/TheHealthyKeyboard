export type ContaminationCategory =
  | 'loose_debris'
  | 'fibres'
  | 'surface_residue'
  | 'sticky_contamination'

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
  cleaning_method: string
  description: string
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
