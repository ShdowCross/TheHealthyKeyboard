<script setup lang="ts">
import { categoryLabels, type AnalysisResponse } from '../types/analysis'

defineProps<{
  imageUrl: string
  analysis: AnalysisResponse
}>()

const colors = {
  loose_debris: 'border-citrus bg-citrus/20 text-ink',
  fibres: 'border-moss bg-moss/20 text-ink',
  surface_residue: 'border-clay bg-clay/20 text-ink',
  sticky_contamination: 'border-red-600 bg-red-600/20 text-ink',
  foreign_object: 'border-sky-700 bg-sky-500/20 text-ink',
}

function confidenceLabel(confidence: number): string {
  return `${Math.round(confidence * 100)}%`
}
</script>

<template>
  <div class="overflow-hidden rounded-md border border-mint bg-white">
    <div class="relative bg-ink/5">
      <img :src="imageUrl" alt="Analyzed keyboard" class="max-h-[68vh] w-full object-contain" />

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
        :class="colors[detection.category]"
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
</template>
