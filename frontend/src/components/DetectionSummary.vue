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

const cleaningMethods = computed(() =>
  Array.from(new Set(props.detections.map((detection) => detection.cleaning_method))),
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
        <li v-for="method in cleaningMethods" :key="method" class="rounded-md bg-white">
          {{ method }}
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
