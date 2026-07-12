<script setup lang="ts">
defineProps<{
  score: number
  label: string
}>()
</script>

<template>
  <div class="min-w-0 rounded-md border border-mint bg-white p-4 sm:p-5">
    <p class="text-sm font-semibold uppercase tracking-wide text-moss">Health score</p>
    <div class="mt-3 flex items-end gap-3">
      <span class="text-5xl font-black leading-none text-ink sm:text-6xl">{{ score }}</span>
      <span class="pb-2 text-lg font-semibold text-moss">/ 100</span>
    </div>
    <p class="mt-3 inline-flex rounded-md bg-mint px-3 py-1 text-sm font-bold text-ink">{{ label }}</p>
  </div>
</template>
