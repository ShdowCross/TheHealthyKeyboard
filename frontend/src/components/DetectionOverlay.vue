<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import {
  categoryLabels,
  type AnalysisResponse,
  type BoundingBox,
  type ContaminationCategory,
} from '../types/analysis'

const props = defineProps<{
  imageUrl: string
  analysis: AnalysisResponse
}>()

const captureRoot = ref<HTMLElement | null>(null)
const sourceImage = ref<HTMLImageElement | null>(null)
const frozenImageUrl = ref('')

const colors: Record<ContaminationCategory, { border: string; fill: string }> = {
  loose_debris: { border: '#eab308', fill: 'rgba(234, 179, 8, 0.2)' },
  fibres: { border: '#4d7c0f', fill: 'rgba(77, 124, 15, 0.2)' },
  surface_residue: { border: '#b45309', fill: 'rgba(180, 83, 9, 0.2)' },
  sticky_contamination: { border: '#dc2626', fill: 'rgba(220, 38, 38, 0.2)' },
  foreign_object: { border: '#0369a1', fill: 'rgba(14, 165, 233, 0.2)' },
}

const colorClasses: Record<ContaminationCategory, string> = {
  loose_debris: 'border-citrus bg-citrus/20 text-ink',
  fibres: 'border-moss bg-moss/20 text-ink',
  surface_residue: 'border-clay bg-clay/20 text-ink',
  sticky_contamination: 'border-red-600 bg-red-600/20 text-ink',
  foreign_object: 'border-sky-700 bg-sky-500/20 text-ink',
}

function confidenceLabel(confidence: number): string {
  return `${Math.round(confidence * 100)}%`
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

function boxToRect(box: BoundingBox, width: number, height: number) {
  const x = clamp(box.x, 0, 1) * width
  const y = clamp(box.y, 0, 1) * height
  const right = clamp(box.x + box.width, 0, 1) * width
  const bottom = clamp(box.y + box.height, 0, 1) * height

  return {
    x,
    y,
    width: Math.max(1, right - x),
    height: Math.max(1, bottom - y),
  }
}

function drawLabel(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  accent: string,
) {
  const fontSize = 12
  const paddingX = 8
  const paddingY = 5
  const availableWidth = Math.max(40, maxWidth - paddingX * 2)
  const measuredWidth = Math.min(context.measureText(text).width, availableWidth)
  const labelWidth = measuredWidth + paddingX * 2
  const labelHeight = fontSize + paddingY * 2
  const labelX = clamp(x, 0, context.canvas.width - labelWidth)
  const labelY = clamp(y, 0, context.canvas.height - labelHeight)

  context.fillStyle = 'rgba(255, 255, 255, 0.9)'
  context.fillRect(labelX, labelY, labelWidth, labelHeight)
  context.fillStyle = accent
  context.fillRect(labelX, labelY, 4, labelHeight)
  context.fillStyle = '#17211a'
  context.fillText(text, labelX + paddingX, labelY + paddingY + fontSize * 0.78, availableWidth)
}

async function freezeOverlay() {
  frozenImageUrl.value = ''
  await nextTick()

  const root = captureRoot.value
  const image = sourceImage.value

  if (!root || !image || !image.complete || image.naturalWidth === 0) return

  const rootRect = root.getBoundingClientRect()
  const imageRect = image.getBoundingClientRect()
  const pixelRatio = window.devicePixelRatio || 1
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')

  if (!context) return

  canvas.width = Math.max(1, Math.round(rootRect.width * pixelRatio))
  canvas.height = Math.max(1, Math.round(rootRect.height * pixelRatio))
  context.scale(pixelRatio, pixelRatio)
  context.fillStyle = '#f6f8f3'
  context.fillRect(0, 0, rootRect.width, rootRect.height)
  context.drawImage(
    image,
    imageRect.left - rootRect.left,
    imageRect.top - rootRect.top,
    imageRect.width,
    imageRect.height,
  )

  const rootWidth = rootRect.width
  const rootHeight = rootRect.height
  const keyboardRect = boxToRect(props.analysis.keyboard.bounding_box, rootWidth, rootHeight)

  context.lineWidth = 2
  context.strokeStyle = '#facc15'
  context.strokeRect(keyboardRect.x, keyboardRect.y, keyboardRect.width, keyboardRect.height)
  context.font = '600 12px system-ui, sans-serif'
  context.textBaseline = 'alphabetic'
  drawLabel(context, 'Keyboard', keyboardRect.x, Math.max(0, keyboardRect.y - 26), 120, '#facc15')

  props.analysis.detections.forEach((detection) => {
    const rect = boxToRect(detection.bounding_box, rootWidth, rootHeight)
    const color = colors[detection.category]

    context.fillStyle = color.fill
    context.fillRect(rect.x, rect.y, rect.width, rect.height)
    context.lineWidth = 2
    context.strokeStyle = color.border
    context.strokeRect(rect.x, rect.y, rect.width, rect.height)
    drawLabel(
      context,
      `${categoryLabels[detection.category]} · ${confidenceLabel(detection.confidence)}`,
      rect.x,
      rect.y,
      Math.max(rect.width, 220),
      color.border,
    )
  })

  frozenImageUrl.value = canvas.toDataURL('image/png')
}

watch(
  () => [props.imageUrl, props.analysis] as const,
  () => {
    void freezeOverlay()
  },
  { immediate: true },
)
</script>

<template>
  <div class="min-w-0 overflow-hidden rounded-md border border-mint bg-white">
    <div class="flex max-h-[62vh] min-h-64 items-center justify-center overflow-auto bg-ink/5 p-2 sm:max-h-[68vh] sm:p-3 xl:max-h-[calc(100vh-23rem)]">
      <img
        v-if="frozenImageUrl"
        :src="frozenImageUrl"
        alt="Analyzed keyboard with generated annotations"
        class="block max-h-[calc(62vh-1rem)] w-auto max-w-full sm:max-h-[calc(68vh-1.5rem)] xl:max-h-[calc(100vh-24.5rem)]"
      />

      <div v-else ref="captureRoot" class="relative inline-block max-w-full">
        <img
          ref="sourceImage"
          :src="imageUrl"
          alt="Analyzed keyboard"
          class="block max-h-[calc(62vh-1rem)] w-auto max-w-full sm:max-h-[calc(68vh-1.5rem)] xl:max-h-[calc(100vh-24.5rem)]"
          @load="freezeOverlay"
        />

      <div
        class="pointer-events-none absolute border-2 border-white outline outline-2 outline-citrus"
        :style="{
          left: `${analysis.keyboard.bounding_box.x * 100}%`,
          top: `${analysis.keyboard.bounding_box.y * 100}%`,
          width: `${analysis.keyboard.bounding_box.width * 100}%`,
          height: `${analysis.keyboard.bounding_box.height * 100}%`,
        }"
      >
        <span class="absolute -top-7 left-0 rounded-sm bg-citrus px-2 py-1 text-xs font-semibold text-ink">
          Keyboard
        </span>
      </div>

      <div
        v-for="detection in analysis.detections"
        :key="detection.id"
        class="pointer-events-none absolute border-2"
        :class="colorClasses[detection.category]"
        :style="{
          left: `${detection.bounding_box.x * 100}%`,
          top: `${detection.bounding_box.y * 100}%`,
          width: `${detection.bounding_box.width * 100}%`,
          height: `${detection.bounding_box.height * 100}%`,
        }"
      >
        <span class="absolute left-0 top-0 max-w-full truncate rounded-br-sm bg-white/90 px-2 py-1 text-xs font-semibold">
          {{ categoryLabels[detection.category] }} · {{ confidenceLabel(detection.confidence) }}
        </span>
      </div>
    </div>
    </div>
  </div>
</template>
