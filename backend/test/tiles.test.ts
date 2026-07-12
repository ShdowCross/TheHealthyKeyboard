import { describe, expect, it } from 'vitest'
import { createInspectionImages, inspectionImageManifest } from '../src/tiles'

const onePixelPng = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgwJ/lz7Q9QAAAABJRU5ErkJggg==',
  'base64',
)

describe('inspection tiles', () => {
  it('creates keyboard crop and eight overlapping tiles without the full original image', async () => {
    const imageSet = await createInspectionImages(
      {
        buffer: onePixelPng,
        mimetype: 'image/png',
      } as Express.Multer.File,
      { x: 0, y: 0, width: 1, height: 1 },
    )

    expect(imageSet.images).toHaveLength(9)
    expect(imageSet.images[0].id).toBe('keyboard_crop')
    expect(imageSet.images.at(-1)?.id).toBe('tile_08')
    expect(inspectionImageManifest(imageSet.images)).toContain('tile_08')
  })
})
