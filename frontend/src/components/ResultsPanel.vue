<script setup lang="ts">
import { computed, ref } from 'vue'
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
const detectionCount = computed(() => props.analysis.detections.length)
const formattedResponse = computed(() => JSON.stringify(props.analysis, null, 2))
const activeInfoTab = ref<'assessment' | 'summary'>('assessment')
</script>

<template>
  <section class="grid min-w-0 gap-4 xl:max-h-[calc(100vh-10.5rem)] xl:grid-rows-[auto_minmax(0,1fr)]">
    <header class="grid min-w-0 gap-3 rounded-md border border-mint bg-white p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-4">
      <div class="min-w-0">
        <p class="text-sm font-semibold uppercase tracking-wide text-moss">Results</p>
        <div class="mt-2 flex min-w-0 flex-wrap gap-2 text-sm">
          <span class="rounded-sm bg-mint px-2.5 py-1 font-semibold text-ink">{{ detectionCount }} targets</span>
          <span class="rounded-sm bg-citrus/35 px-2.5 py-1 font-semibold text-ink">{{ estimatedCleaningMinutes }} min clean</span>
          <span class="rounded-sm bg-white px-2.5 py-1 font-semibold text-moss ring-1 ring-mint">{{ label }}</span>
        </div>
      </div>

      <button class="rounded-md bg-ink px-4 py-3 font-semibold text-white hover:bg-moss" @click="emit('reset')">
        Scan another keyboard
      </button>
    </header>

    <div class="grid min-w-0 gap-4 xl:min-h-0 xl:grid-cols-[minmax(0,1.05fr)_minmax(20rem,0.8fr)_minmax(22rem,26rem)] xl:grid-rows-[minmax(0,1fr)_auto]">
      <section class="min-w-0 xl:col-start-1 xl:row-start-1 xl:min-h-0">
        <DetectionOverlay :image-url="imageUrl" :analysis="analysis" class="min-w-0 xl:min-h-0" />
      </section>

      <section class="min-w-0 xl:col-start-2 xl:row-start-1 xl:min-h-0 xl:overflow-hidden">
        <DetectionSummary :detections="analysis.detections" />
      </section>

      <aside class="grid min-w-0 content-start gap-4 xl:col-start-3 xl:row-span-2 xl:row-start-1 xl:min-h-0 xl:overflow-auto">
        <HealthScore :score="score" :label="label" />

        <section class="grid min-w-0 overflow-hidden rounded-md border border-mint bg-white">
          <div class="grid grid-cols-2 gap-1 border-b border-mint bg-mint/35 p-1">
            <button
              class="rounded-sm px-3 py-2 text-sm font-bold transition"
              :class="activeInfoTab === 'assessment' ? 'bg-white text-ink shadow-sm' : 'text-moss hover:bg-white/70'"
              type="button"
              @click="activeInfoTab = 'assessment'"
            >
              Assessment
            </button>
            <button
              class="rounded-sm px-3 py-2 text-sm font-bold transition"
              :class="activeInfoTab === 'summary' ? 'bg-white text-ink shadow-sm' : 'text-moss hover:bg-white/70'"
              type="button"
              @click="activeInfoTab = 'summary'"
            >
              Summary
            </button>
          </div>

          <div class="max-h-80 overflow-auto p-4 text-sm text-ink xl:max-h-[32rem]">
            <div v-if="activeInfoTab === 'assessment'" class="grid gap-3">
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

            <div v-else class="grid gap-2">
              <p v-for="line in analysis.summary" :key="line">{{ line }}</p>
              <p class="text-moss">{{ analysis.image_quality.notes }}</p>
            </div>
          </div>
        </section>
      </aside>

      <section class="grid min-w-0 overflow-hidden rounded-md border border-mint bg-white xl:col-span-2 xl:col-start-1 xl:row-start-2">
        <div class="p-4">
          <p class="text-sm font-semibold uppercase tracking-wide text-moss">OpenAI response</p>
          <p class="mt-1 text-sm text-moss">Raw payload</p>
        </div>
        <pre class="max-h-56 max-w-full overflow-auto whitespace-pre-wrap break-words border-t border-mint bg-ink p-4 text-xs leading-relaxed text-mint xl:max-h-44">{{ formattedResponse }}</pre>
      </section>
    </div>
  </section>
</template>
