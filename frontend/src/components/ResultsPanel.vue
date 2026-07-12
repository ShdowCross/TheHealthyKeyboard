<script setup lang="ts">
import { computed } from 'vue'
import DetectionOverlay from './DetectionOverlay.vue'
import DetectionSummary from './DetectionSummary.vue'
import HealthScore from './HealthScore.vue'
import {
  calculateEstimatedCleaningMinutes,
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
const estimatedCleaningMinutes = computed(() =>
  calculateEstimatedCleaningMinutes(props.analysis.detections),
)
const formattedResponse = computed(() => JSON.stringify(props.analysis, null, 2))
</script>

<template>
  <section class="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(20rem,22rem)]">
    <DetectionOverlay :image-url="imageUrl" :analysis="analysis" class="min-w-0 xl:col-start-1 xl:row-start-1" />

    <aside class="grid min-w-0 content-start gap-4 md:grid-cols-2 xl:col-start-2 xl:row-span-3 xl:row-start-1 xl:grid-cols-1">
      <HealthScore :score="score" :label="label" />

      <section class="min-w-0 rounded-md border border-mint bg-white p-4 sm:p-5">
        <p class="text-sm font-semibold uppercase tracking-wide text-moss">Assessment</p>
        <div class="mt-4 grid gap-3 text-sm text-ink">
          <p>
            <span class="font-semibold">Level:</span>
            {{ analysis.assessment.contamination_level }}
          </p>
          <p>
            <span class="font-semibold">Estimated cleaning:</span>
            {{ estimatedCleaningMinutes }} min
          </p>
          <p class="text-moss">{{ analysis.assessment.overall_recommendation }}</p>
        </div>
      </section>

      <section class="min-w-0 rounded-md border border-mint bg-white p-4 sm:p-5">
        <p class="text-sm font-semibold uppercase tracking-wide text-moss">Summary</p>
        <ul class="mt-4 grid gap-2 text-sm text-ink">
          <li v-for="line in analysis.summary" :key="line">{{ line }}</li>
        </ul>
        <p class="mt-4 text-sm text-moss">{{ analysis.image_quality.notes }}</p>
      </section>

      <button class="rounded-md bg-ink px-4 py-3 font-semibold text-white hover:bg-moss md:col-span-2 xl:col-span-1" @click="emit('reset')">
        Scan another keyboard
      </button>
    </aside>

    <DetectionSummary :detections="analysis.detections" class="min-w-0 xl:col-start-1 xl:row-start-2" />

    <section class="min-w-0 rounded-md border border-mint bg-white p-4 sm:p-5 xl:col-start-1 xl:row-start-3">
      <p class="text-sm font-semibold uppercase tracking-wide text-moss">OpenAI response</p>
      <pre class="mt-4 max-h-80 max-w-full overflow-auto whitespace-pre-wrap break-words rounded-md bg-ink p-4 text-xs leading-relaxed text-mint sm:max-h-96">{{ formattedResponse }}</pre>
    </section>
  </section>
</template>
