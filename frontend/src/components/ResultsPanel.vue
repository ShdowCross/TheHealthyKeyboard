<script setup lang="ts">
import { computed } from 'vue'
import DetectionOverlay from './DetectionOverlay.vue'
import DetectionSummary from './DetectionSummary.vue'
import HealthScore from './HealthScore.vue'
import {
  calculateHealthScore,
  getHealthLabel,
  type AnalysisResponse,
} from '../types/analysis'

const props = defineProps<{
  imageUrl: string
  analysis: AnalysisResponse
}>()

const emit = defineEmits<{
  reset: []
}>()

const score = computed(() => calculateHealthScore(props.analysis.detections))
const label = computed(() => getHealthLabel(score.value))
</script>

<template>
  <section class="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
    <DetectionOverlay :image-url="imageUrl" :analysis="analysis" />

    <aside class="grid content-start gap-4">
      <HealthScore :score="score" :label="label" />

      <section class="rounded-md border border-mint bg-white p-5">
        <p class="text-sm font-semibold uppercase tracking-wide text-moss">Summary</p>
        <ul class="mt-4 grid gap-2 text-sm text-ink">
          <li v-for="line in analysis.summary" :key="line">{{ line }}</li>
        </ul>
        <p class="mt-4 text-sm text-moss">{{ analysis.image_quality.notes }}</p>
      </section>

      <DetectionSummary :detections="analysis.detections" />

      <button class="rounded-md bg-ink px-4 py-3 font-semibold text-white hover:bg-moss" @click="emit('reset')">
        Scan another keyboard
      </button>
    </aside>
  </section>
</template>
