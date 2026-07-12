<script setup lang="ts">
import { computed } from 'vue'
import {
  categoryLabels,
  type ContaminationCategory,
  type Detection,
} from '../types/analysis'

const props = defineProps<{
  detections: Detection[]
}>()

const categories: ContaminationCategory[] = [
  'loose_debris',
  'fibres',
  'surface_residue',
  'sticky_contamination',
  'foreign_object',
]

const counts = computed(() =>
  categories.map((category) => ({
    category,
    label: categoryLabels[category],
    count: props.detections.filter((detection) => detection.category === category).length,
  })),
)

const defaultCleaningMethods: Record<ContaminationCategory, string> = {
  loose_debris: 'Brush or blow',
  fibres: 'Brush or tweeze',
  surface_residue: 'Wipe with microfiber',
  sticky_contamination: 'Carefully alcohol-wipe',
  foreign_object: 'Manually remove',
}

function summarizeRegions(regions: string[]): string {
  const text = regions.join(' ').toLowerCase()
  const summary: string[] = []

  if (text.includes('upper') || text.includes('frame')) summary.push('upper frame')
  if (text.includes('function')) summary.push('function-row gaps')
  if (text.includes('number')) summary.push('number-row gaps')
  if (text.includes('right')) summary.push('right-side gaps')
  if (text.includes('left')) summary.push('left-side gaps')
  if (text.includes('lower')) summary.push('lower key gaps')
  if (text.includes('spacebar')) summary.push('spacebar')
  if (text.includes('home')) summary.push('home row')
  if (text.includes('arrow')) summary.push('arrow-key area')

  return Array.from(new Set(summary)).slice(0, 3).join(', ') || 'marked regions'
}

const cleaningMethods = computed(() =>
  categories
    .map((category) => {
      const targets = props.detections
        .filter((detection) => detection.category === category)
        .map((detection) => detection.cleaning_target)

      return {
        category,
        method: defaultCleaningMethods[category],
        regions: summarizeRegions(Array.from(new Set(targets))),
      }
    })
    .filter((item) => item.regions.length > 0),
)
</script>

<template>
  <div class="grid gap-4">
    <section class="rounded-md border border-mint bg-white p-5">
      <p class="text-sm font-semibold uppercase tracking-wide text-moss">Category counts</p>
      <dl class="mt-4 grid grid-cols-2 gap-3">
        <div v-for="item in counts" :key="item.category" class="rounded-md bg-mint/60 p-3">
          <dt class="text-sm text-moss">{{ item.label }}</dt>
          <dd class="mt-1 text-2xl font-bold text-ink">{{ item.count }}</dd>
        </div>
      </dl>
    </section>

    <section class="rounded-md border border-mint bg-white p-5">
      <p class="text-sm font-semibold uppercase tracking-wide text-moss">Cleaning methods</p>
      <ul class="mt-4 grid gap-2 text-sm text-ink">
        <li v-for="item in cleaningMethods" :key="item.category" class="rounded-md bg-white">
          {{ item.method }}: {{ item.regions }}.
        </li>
        <li v-if="cleaningMethods.length === 0" class="text-moss">No cleaning action needed from this scan.</li>
      </ul>
    </section>

    <section class="rounded-md border border-mint bg-white p-5">
      <p class="text-sm font-semibold uppercase tracking-wide text-moss">Cleaning targets</p>
      <ul class="mt-4 grid gap-3 text-sm text-ink">
        <li v-for="detection in detections" :key="detection.id" class="rounded-md bg-mint/50 p-3">
          <p class="font-semibold">{{ detection.cleaning_target }} · {{ categoryLabels[detection.category] }} · {{ detection.visibility }}</p>
          <p class="mt-1">{{ detection.reason }}</p>
          <p class="mt-1 text-moss">{{ detection.evidence }}</p>
        </li>
        <li v-if="detections.length === 0" class="text-moss">No visible cleaning targets were detected.</li>
      </ul>
    </section>
  </div>
</template>
