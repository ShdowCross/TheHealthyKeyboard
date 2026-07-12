<script setup lang="ts">
import { ref } from 'vue'
import type { BoundingBox } from '../types/analysis'

const props = defineProps<{
  imageUrl: string
  filename: string
  keyboardBox: BoundingBox
}>()

const emit = defineEmits<{
  analyze: []
  replace: []
  'update:keyboardBox': [box: BoundingBox]
}>()

type DragMode = 'move' | 'nw' | 'ne' | 'sw' | 'se'

const frameRef = ref<HTMLElement | null>(null)
const minimumSize = 0.08

let drag:
  | {
      mode: DragMode
      startX: number
      startY: number
      startBox: BoundingBox
      frame: DOMRect
    }
  | null = null

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function sanitizeBox(box: BoundingBox): BoundingBox {
  const width = clamp(box.width, minimumSize, 1)
  const height = clamp(box.height, minimumSize, 1)
  const x = clamp(box.x, 0, 1 - width)
  const y = clamp(box.y, 0, 1 - height)

  return { x, y, width, height }
}

function updateBox(box: BoundingBox) {
  emit('update:keyboardBox', sanitizeBox(box))
}

function nudge(dx: number, dy: number) {
  updateBox({
    ...props.keyboardBox,
    x: props.keyboardBox.x + dx,
    y: props.keyboardBox.y + dy,
  })
}

function resetBox() {
  updateBox({
    x: 0.08,
    y: 0.18,
    width: 0.84,
    height: 0.58,
  })
}

function resizeBox(mode: DragMode, dx: number, dy: number): BoundingBox {
  const box = { ...drag!.startBox }

  if (mode.includes('w')) {
    const nextX = clamp(box.x + dx, 0, box.x + box.width - minimumSize)
    box.width = box.width + box.x - nextX
    box.x = nextX
  }

  if (mode.includes('e')) {
    box.width = clamp(box.width + dx, minimumSize, 1 - box.x)
  }

  if (mode.includes('n')) {
    const nextY = clamp(box.y + dy, 0, box.y + box.height - minimumSize)
    box.height = box.height + box.y - nextY
    box.y = nextY
  }

  if (mode.includes('s')) {
    box.height = clamp(box.height + dy, minimumSize, 1 - box.y)
  }

  return box
}

function handlePointerMove(event: PointerEvent) {
  if (!drag) return

  const dx = (event.clientX - drag.startX) / drag.frame.width
  const dy = (event.clientY - drag.startY) / drag.frame.height

  if (drag.mode === 'move') {
    updateBox({
      ...drag.startBox,
      x: drag.startBox.x + dx,
      y: drag.startBox.y + dy,
    })
    return
  }

  updateBox(resizeBox(drag.mode, dx, dy))
}

function stopDrag() {
  drag = null
  window.removeEventListener('pointermove', handlePointerMove)
  window.removeEventListener('pointerup', stopDrag)
}

function startDrag(event: PointerEvent, mode: DragMode) {
  const frame = frameRef.value?.getBoundingClientRect()
  if (!frame) return

  event.preventDefault()
  drag = {
    mode,
    startX: event.clientX,
    startY: event.clientY,
    startBox: { ...props.keyboardBox },
    frame,
  }
  window.addEventListener('pointermove', handlePointerMove)
  window.addEventListener('pointerup', stopDrag)
}
</script>

<template>
  <section class="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,18rem)]">
    <div class="min-w-0 overflow-hidden rounded-md border border-mint bg-white">
      <div class="flex max-h-[62vh] min-h-64 items-center justify-center overflow-auto bg-ink/5 p-2 sm:max-h-[68vh] sm:p-3">
        <div ref="frameRef" class="relative inline-block max-w-full select-none">
          <img :src="imageUrl" :alt="filename" class="block max-h-[calc(62vh-1rem)] w-auto max-w-full sm:max-h-[calc(68vh-1.5rem)]" />
        <button
          class="absolute cursor-move touch-none border-2 border-citrus bg-citrus/15 text-left shadow-[0_0_0_1px_rgba(23,33,27,0.25)]"
          :style="{
            left: `${keyboardBox.x * 100}%`,
            top: `${keyboardBox.y * 100}%`,
            width: `${keyboardBox.width * 100}%`,
            height: `${keyboardBox.height * 100}%`,
          }"
          type="button"
          aria-label="Move keyboard boundary"
          @pointerdown="startDrag($event, 'move')"
        >
          <span class="absolute -top-8 left-0 rounded-sm bg-citrus px-2 py-1 text-xs font-semibold text-ink">
            Keyboard boundary
          </span>
          <span
            v-for="handle in ['nw', 'ne', 'sw', 'se']"
            :key="handle"
            class="absolute h-4 w-4 rounded-sm border border-ink bg-citrus"
            :class="{
              '-left-2 -top-2 cursor-nwse-resize': handle === 'nw',
              '-right-2 -top-2 cursor-nesw-resize': handle === 'ne',
              '-bottom-2 -left-2 cursor-nesw-resize': handle === 'sw',
              '-bottom-2 -right-2 cursor-nwse-resize': handle === 'se',
            }"
            @pointerdown.stop="startDrag($event, handle as DragMode)"
          />
        </button>
      </div>
      </div>
    </div>

    <aside class="flex min-w-0 flex-col justify-between rounded-md border border-mint bg-white p-4 sm:p-5">
      <div class="min-w-0">
        <p class="text-sm font-semibold uppercase tracking-wide text-moss">Preview</p>
        <h2 class="mt-2 break-words text-2xl font-bold text-ink">{{ filename }}</h2>
        <p class="mt-3 text-sm text-moss">
          Move the boundary over the keyboard before analysis. Replace the image if
          the keyboard is cropped or heavily obscured.
        </p>
      </div>

      <div class="mt-6 grid gap-3">
        <div class="grid gap-2">
          <div class="grid grid-cols-3 gap-2">
            <span />
            <button class="min-h-11 rounded-md border border-moss px-2 py-2 text-sm font-semibold text-ink hover:bg-mint sm:px-3 sm:text-base" type="button" @click="nudge(0, -0.01)">
              Up
            </button>
            <span />
            <button class="min-h-11 rounded-md border border-moss px-2 py-2 text-sm font-semibold text-ink hover:bg-mint sm:px-3 sm:text-base" type="button" @click="nudge(-0.01, 0)">
              Left
            </button>
            <button class="min-h-11 rounded-md border border-moss px-2 py-2 text-sm font-semibold text-ink hover:bg-mint sm:px-3 sm:text-base" type="button" @click="resetBox">
              Reset
            </button>
            <button class="min-h-11 rounded-md border border-moss px-2 py-2 text-sm font-semibold text-ink hover:bg-mint sm:px-3 sm:text-base" type="button" @click="nudge(0.01, 0)">
              Right
            </button>
            <span />
            <button class="min-h-11 rounded-md border border-moss px-2 py-2 text-sm font-semibold text-ink hover:bg-mint sm:px-3 sm:text-base" type="button" @click="nudge(0, 0.01)">
              Down
            </button>
            <span />
          </div>
        </div>
        <button class="rounded-md bg-ink px-4 py-3 font-semibold text-white hover:bg-moss" @click="emit('analyze')">
          Analyze keyboard
        </button>
        <button class="rounded-md border border-moss px-4 py-3 font-semibold text-ink hover:bg-mint" @click="emit('replace')">
          Replace image
        </button>
      </div>
    </aside>
  </section>
</template>
