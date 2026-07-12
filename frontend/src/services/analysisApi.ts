import type { AnalysisResponse, BoundingBox } from '../types/analysis'

export class AnalysisApiError extends Error {
  constructor(
    message: string,
    readonly returnValue: string,
  ) {
    super(message)
    this.name = 'AnalysisApiError'
  }
}

function formatReturnValue(text: string): string {
  if (!text) return ''

  try {
    return JSON.stringify(JSON.parse(text), null, 2)
  } catch {
    return text
  }
}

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
    throw new AnalysisApiError(
      'Backend is not reachable. Start it with npm run dev:backend, then try again.',
      '',
    )
  }

  if (!response.ok) {
    const text = await response.text().catch(() => '')
    const returnValue = formatReturnValue(text)
    let message = 'The analysis request failed.'

    if (text) {
      try {
        const body = JSON.parse(text) as { message?: unknown }
        if (typeof body.message === 'string') {
          message = body.message
        }
      } catch {
        message = text
      }
    }

    throw new AnalysisApiError(message, returnValue)
  }

  return response.json()
}
