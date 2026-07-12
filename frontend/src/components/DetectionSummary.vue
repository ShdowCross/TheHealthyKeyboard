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

const defaultCleaningMethods: Record<ContaminationCategory, string> = {
  loose_debris: 'Brush or blow',
  fibres: 'Brush or tweeze',
  surface_residue: 'Wipe with microfiber',
  sticky_contamination: 'Carefully alcohol-wipe',
  foreign_object: 'Manually remove',
}

const categoryStyles: Record<
  ContaminationCategory,
  {
    panel: string
    icon: string
    bar: string
    count: string
    detail: string
  }
> = {
  loose_debris: {
    panel: 'border-citrus bg-citrus/20',
    icon: 'bg-citrus/25',
    bar: 'bg-citrus',
    count: 'bg-citrus text-ink',
    detail: 'border-l-4 border-citrus bg-citrus/15',
  },
  fibres: {
    panel: 'border-moss bg-moss/15',
    icon: 'bg-moss/20',
    bar: 'bg-moss',
    count: 'bg-moss text-white',
    detail: 'border-l-4 border-moss bg-moss/10',
  },
  surface_residue: {
    panel: 'border-clay bg-clay/15',
    icon: 'bg-clay/20',
    bar: 'bg-clay',
    count: 'bg-clay text-white',
    detail: 'border-l-4 border-clay bg-clay/10',
  },
  sticky_contamination: {
    panel: 'border-red-600 bg-red-600/15',
    icon: 'bg-red-600/20',
    bar: 'bg-red-600',
    count: 'bg-red-600 text-white',
    detail: 'border-l-4 border-red-600 bg-red-600/10',
  },
  foreign_object: {
    panel: 'border-sky-700 bg-sky-500/15',
    icon: 'bg-sky-500/20',
    bar: 'bg-sky-700',
    count: 'bg-sky-700 text-white',
    detail: 'border-l-4 border-sky-700 bg-sky-500/10',
  },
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

const groupedTargets = computed(() =>
  categories
    .map((category) => {
      const detections = props.detections.filter((detection) => detection.category === category)
      const targets = detections.map((detection) => detection.cleaning_target)

      return {
        category,
        label: categoryLabels[category],
        count: detections.length,
        detections,
        method: defaultCleaningMethods[category],
        regions: summarizeRegions(Array.from(new Set(targets))),
      }
    })
    .filter((item) => item.count > 0),
)
</script>

<template>
  <div class="grid h-full min-h-0 min-w-0 gap-4">
    <section class="grid min-h-0 min-w-0 grid-rows-[auto_minmax(0,1fr)] rounded-md border border-mint bg-white p-4 sm:p-5">
      <p class="text-sm font-semibold uppercase tracking-wide text-moss">Cleaning targets</p>
      <div class="mt-4 grid max-h-[28rem] gap-3 overflow-auto pr-1 xl:max-h-none">
        <details
          v-for="item in groupedTargets"
          :key="item.category"
          class="group min-w-0 overflow-hidden rounded-md border"
          :class="categoryStyles[item.category].panel"
        >
          <summary class="grid cursor-pointer list-none grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-3 p-3 text-left marker:hidden">
            <span class="grid h-6 w-6 place-items-center rounded-sm" :class="categoryStyles[item.category].icon">
              <span class="grid gap-0.5" aria-hidden="true">
                <span class="block h-0.5 w-3 transition group-open:translate-y-1 group-open:rotate-45" :class="categoryStyles[item.category].bar" />
                <span class="block h-0.5 w-3 transition group-open:opacity-0" :class="categoryStyles[item.category].bar" />
                <span class="block h-0.5 w-3 transition group-open:-translate-y-1 group-open:-rotate-45" :class="categoryStyles[item.category].bar" />
              </span>
            </span>
            <span class="min-w-0">
              <span class="block truncate font-semibold text-ink">{{ item.label }}</span>
              <span class="mt-0.5 block truncate text-sm text-moss">{{ item.method }}: {{ item.regions }}</span>
            </span>
            <span class="rounded-sm px-2 py-1 text-sm font-bold" :class="categoryStyles[item.category].count">{{ item.count }}</span>
          </summary>

          <ul class="grid max-h-60 gap-2 overflow-auto border-t border-mint bg-white p-3 pr-2 text-sm text-ink xl:max-h-72">
            <li
              v-for="detection in item.detections"
              :key="detection.id"
              class="min-w-0 break-words rounded-md p-3"
              :class="categoryStyles[item.category].detail"
            >
              <p class="font-semibold">{{ detection.cleaning_target }} · {{ detection.visibility }}</p>
              <p class="mt-1">{{ detection.reason }}</p>
              <p class="mt-1 text-moss">{{ detection.evidence }}</p>
            </li>
          </ul>
        </details>

        <p v-if="groupedTargets.length === 0" class="text-sm text-moss">No visible cleaning targets were detected.</p>
      </div>
    </section>
  </div>
</template>
