import type { AnalysisResponse, BoundingBox } from '../types/analysis'

export async function analyzeImage(image: File, keyboardBox: BoundingBox): Promise<AnalysisResponse> {
  const formData = new FormData()
  formData.append('image', image)
  formData.append('keyboard_box', JSON.stringify(keyboardBox))

  let response: Response

  try {
    response = await fetch('/api/analyze', {
      method: 'POST',
      body: formData,
    })
  } catch {
    throw new Error('Backend is not reachable. Start it with npm run dev:backend, then try again.')
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw new Error(body?.message ?? 'The analysis request failed.')
  }

  return response.json()
}
