<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import AnalysisLoader from './components/AnalysisLoader.vue'
import CaptureGuide from './components/CaptureGuide.vue'
import ImagePreview from './components/ImagePreview.vue'
import ImageUploader from './components/ImageUploader.vue'
import ResultsPanel from './components/ResultsPanel.vue'
import { AnalysisApiError, analyzeImage } from './services/analysisApi'
import type { AnalysisResponse, BoundingBox } from './types/analysis'

type AppState = 'landing' | 'preview' | 'analyzing' | 'results' | 'error'

const supportedTypes = ['image/jpeg', 'image/png', 'image/webp']

const state = ref<AppState>('landing')
const selectedFile = ref<File | null>(null)
const imageUrl = ref<string | null>(null)
const analysis = ref<AnalysisResponse | null>(null)
const errorMessage = ref('')
const errorReturnValue = ref('')
const keyboardBox = ref<BoundingBox>({
  x: 0.08,
  y: 0.18,
  width: 0.84,
  height: 0.58,
})

const canShowResults = computed(
  () => state.value === 'results' && imageUrl.value && analysis.value,
)

function clearObjectUrl() {
  if (imageUrl.value) {
    URL.revokeObjectURL(imageUrl.value)
  }
  imageUrl.value = null
}

function selectImage(file: File) {
  if (!supportedTypes.includes(file.type)) {
    selectedFile.value = null
    analysis.value = null
    keyboardBox.value = { x: 0.08, y: 0.18, width: 0.84, height: 0.58 }
    clearObjectUrl()
    errorMessage.value = 'Please choose a JPEG, PNG, or WebP keyboard photo.'
    errorReturnValue.value = ''
    state.value = 'error'
    return
  }

  clearObjectUrl()
  selectedFile.value = file
  analysis.value = null
  errorMessage.value = ''
  errorReturnValue.value = ''
  keyboardBox.value = { x: 0.08, y: 0.18, width: 0.84, height: 0.58 }
  imageUrl.value = URL.createObjectURL(file)
  state.value = 'preview'
}

async function runAnalysis() {
  if (!selectedFile.value) return

  state.value = 'analyzing'
  errorMessage.value = ''
  errorReturnValue.value = ''

  try {
    const result = await analyzeImage(selectedFile.value, keyboardBox.value)

    if (!result.image_quality.usable) {
      throw new Error(result.image_quality.notes || 'The image is not usable for analysis.')
    }

    if (!result.keyboard.detected) {
      throw new Error(result.image_quality.notes || 'No keyboard was detected in the image.')
    }

    analysis.value = result
    state.value = 'results'
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : 'The keyboard analysis could not be completed.'
    errorReturnValue.value = error instanceof AnalysisApiError ? error.returnValue : ''
    state.value = 'error'
  }
}

function reset() {
  selectedFile.value = null
  analysis.value = null
  errorMessage.value = ''
  errorReturnValue.value = ''
  keyboardBox.value = { x: 0.08, y: 0.18, width: 0.84, height: 0.58 }
  clearObjectUrl()
  state.value = 'landing'
}

onBeforeUnmount(clearObjectUrl)
</script>

<template>
  <main class="min-h-screen overflow-x-hidden bg-[#f5f7f2] px-3 py-4 sm:px-6 sm:py-6 lg:px-8">
    <div class="mx-auto grid w-full max-w-7xl gap-5 sm:gap-6">
      <header class="grid min-w-0 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(16rem,26rem)] sm:items-end sm:justify-between">
        <div class="min-w-0">
          <p class="text-sm font-bold uppercase tracking-wide text-clay">Local prototype</p>
          <h1 class="mt-2 text-3xl font-black leading-tight text-ink sm:text-5xl">Keyboard Health Check</h1>
        </div>
        <p class="text-sm text-moss sm:text-right">
          Upload or capture a keyboard photo, then review visible contamination with
          normalized overlays and a frontend-calculated health score.
        </p>
      </header>

      <template v-if="state === 'landing'">
        <ImageUploader @selected="selectImage" />
        <CaptureGuide />
      </template>

      <ImagePreview
        v-else-if="state === 'preview' && imageUrl && selectedFile"
        :image-url="imageUrl"
        :filename="selectedFile.name"
        v-model:keyboard-box="keyboardBox"
        @analyze="runAnalysis"
        @replace="reset"
      />

      <AnalysisLoader v-else-if="state === 'analyzing'" />

      <ResultsPanel
        v-else-if="canShowResults"
        :image-url="imageUrl!"
        :analysis="analysis!"
        @reset="reset"
      />

      <section v-else class="min-w-0 rounded-md border border-clay/40 bg-white p-4 sm:p-6">
        <p class="text-sm font-semibold uppercase tracking-wide text-clay">Try again</p>
        <h2 class="mt-2 text-2xl font-bold text-ink">{{ errorMessage }}</h2>
        <section class="mt-5 min-w-0 rounded-md border border-mint bg-white p-4 sm:p-5">
          <p class="text-sm font-semibold uppercase tracking-wide text-moss">Returned value</p>
          <pre class="mt-4 min-h-32 max-w-full whitespace-pre-wrap break-words rounded-md bg-ink p-4 text-xs leading-relaxed text-mint">{{ errorReturnValue }}</pre>
        </section>
        <div class="mt-5 flex flex-col gap-3 sm:flex-row">
          <button class="rounded-md bg-ink px-4 py-3 font-semibold text-white hover:bg-moss" @click="reset">
            Start over
          </button>
          <button
            v-if="selectedFile"
            class="rounded-md border border-moss px-4 py-3 font-semibold text-ink hover:bg-mint"
            @click="state = 'preview'"
          >
            Back to preview
          </button>
        </div>
      </section>
    </div>
  </main>
</template>
