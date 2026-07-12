import sharp, { type Sharp } from 'sharp'
import type { BoundingBox } from './types.js'

export interface InspectionImage {
  id: string
  label: string
  imageUrl: string
  boundingBox: BoundingBox
}

export interface InspectionImageSet {
  keyboardBox: BoundingBox
  images: InspectionImage[]
}

interface PixelBox {
  left: number
  top: number
  width: number
  height: number
}

const tileNames = [
  'top_left',
  'top_middle_left',
  'top_middle_right',
  'top_right',
  'bottom_left',
  'bottom_middle_left',
  'bottom_middle_right',
  'bottom_right',
]

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function sanitizeBox(box: BoundingBox): BoundingBox {
  const width = clamp(box.width, 0.01, 1)
  const height = clamp(box.height, 0.01, 1)

  return {
    x: clamp(box.x, 0, 1 - width),
    y: clamp(box.y, 0, 1 - height),
    width,
    height,
  }
}

function toPixelBox(box: BoundingBox, imageWidth: number, imageHeight: number): PixelBox {
  const sanitized = sanitizeBox(box)
  const left = Math.floor(sanitized.x * imageWidth)
  const top = Math.floor(sanitized.y * imageHeight)
  const right = Math.ceil((sanitized.x + sanitized.width) * imageWidth)
  const bottom = Math.ceil((sanitized.y + sanitized.height) * imageHeight)

  return {
    left,
    top,
    width: Math.max(1, Math.min(imageWidth - left, right - left)),
    height: Math.max(1, Math.min(imageHeight - top, bottom - top)),
  }
}

function dataUrl(mimeType: string, buffer: Buffer): string {
  return `data:${mimeType};base64,${buffer.toString('base64')}`
}

function tileBoxes(): BoundingBox[] {
  const columns = 4
  const rows = 2
  const overlap = 0.25
  const tileWidth = 1 / (columns - overlap * (columns - 1))
  const tileHeight = 1 / (rows - overlap * (rows - 1))
  const stepX = tileWidth * (1 - overlap)
  const stepY = tileHeight * (1 - overlap)
  const boxes: BoundingBox[] = []

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      boxes.push({
        x: column * stepX,
        y: row * stepY,
        width: tileWidth,
        height: tileHeight,
      })
    }
  }

  return boxes.map(sanitizeBox)
}

async function cropToJpeg(
  image: Sharp,
  box: BoundingBox,
  imageWidth: number,
  imageHeight: number,
): Promise<string> {
  const pixelBox = toPixelBox(box, imageWidth, imageHeight)
  const buffer = await image
    .clone()
    .extract(pixelBox)
    .rotate()
    .jpeg({ quality: 92, mozjpeg: true })
    .toBuffer()

  return dataUrl('image/jpeg', buffer)
}

export async function createInspectionImages(
  file: Express.Multer.File,
  keyboardBox: BoundingBox | null,
): Promise<InspectionImageSet> {
  const source = sharp(file.buffer, { failOn: 'none' }).rotate()
  const metadata = await source.metadata()

  if (!metadata.width || !metadata.height) {
    throw new Error('Unable to read image dimensions.')
  }

  const cropCoordinateBox = { x: 0, y: 0, width: 1, height: 1 }
  const box = sanitizeBox(keyboardBox ?? cropCoordinateBox)
  const images: InspectionImage[] = [
    {
      id: 'keyboard_crop',
      label: 'keyboard_crop_from_user_boundary',
      imageUrl: await cropToJpeg(source, box, metadata.width, metadata.height),
      boundingBox: cropCoordinateBox,
    },
  ]

  const tiles = tileBoxes()
  for (const [index, tile] of tiles.entries()) {
    const originalTile = {
      x: box.x + tile.x * box.width,
      y: box.y + tile.y * box.height,
      width: tile.width * box.width,
      height: tile.height * box.height,
    }

    images.push({
      id: `tile_${String(index + 1).padStart(2, '0')}`,
      label: tileNames[index] ?? `tile_${index + 1}`,
      imageUrl: await cropToJpeg(source, originalTile, metadata.width, metadata.height),
      boundingBox: tile,
    })
  }

  return {
    keyboardBox: box,
    images,
  }
}

export function inspectionImageManifest(images: InspectionImage[]): string {
  return images
    .map((image) => `${image.id} (${image.label}) covers normalized box ${JSON.stringify(image.boundingBox)}`)
    .join('\n')
}
