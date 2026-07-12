import type { AnalysisResponse } from '../types/analysis'

export const mockAnalysis: AnalysisResponse = {
  image_quality: {
    usable: true,
    flash_detected: false,
    notes: 'Image is sharp enough for a visual keyboard hygiene estimate.',
  },
  keyboard: {
    detected: true,
    confidence: 0.96,
    orientation: 'landscape',
    coverage_percent: 88,
    bounding_box: {
      x: 0.08,
      y: 0.18,
      width: 0.84,
      height: 0.58,
    },
  },
  summary: [
    'Light debris is visible between several central keys.',
    'A small fibre cluster appears near the left side of the keyboard.',
    'The most used key surfaces show mild residue.',
  ],
  detections: [
    {
      id: 'det_001',
      category: 'loose_debris',
      confidence: 0.88,
      severity: 2,
      cleaning_method: 'Compressed air or soft brush',
      description: 'Small loose particles between the central key gaps.',
      bounding_box: {
        x: 0.42,
        y: 0.42,
        width: 0.18,
        height: 0.12,
      },
    },
    {
      id: 'det_002',
      category: 'fibres',
      confidence: 0.82,
      severity: 2,
      cleaning_method: 'Brush or tweezers',
      description: 'Fine lint or hair caught along the left key column.',
      bounding_box: {
        x: 0.17,
        y: 0.36,
        width: 0.12,
        height: 0.18,
      },
    },
    {
      id: 'det_003',
      category: 'surface_residue',
      confidence: 0.79,
      severity: 2,
      cleaning_method: 'Microfiber cloth',
      description: 'Mild fingerprint residue on frequently used keys.',
      bounding_box: {
        x: 0.58,
        y: 0.31,
        width: 0.22,
        height: 0.2,
      },
    },
  ],
}

export async function analyzeImage(image: File): Promise<AnalysisResponse> {
  if (import.meta.env.VITE_USE_MOCK_ANALYSIS === 'true') {
    await new Promise((resolve) => window.setTimeout(resolve, 700))
    return mockAnalysis
  }

  const formData = new FormData()
  formData.append('image', image)

  const response = await fetch('/api/analyze', {
    method: 'POST',
    body: formData,
  })

  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw new Error(body?.message ?? 'The analysis request failed.')
  }

  return response.json()
}
