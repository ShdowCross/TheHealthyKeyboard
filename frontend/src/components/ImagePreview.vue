<script setup lang="ts">
defineProps<{
  imageUrl: string
  filename: string
}>()

const emit = defineEmits<{
  analyze: []
  replace: []
}>()
</script>

<template>
  <section class="grid gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]">
    <div class="overflow-hidden rounded-md border border-mint bg-white">
      <div class="relative bg-ink/5">
        <img :src="imageUrl" :alt="filename" class="max-h-[68vh] w-full object-contain" />
        <div class="pointer-events-none absolute inset-4 rounded-md border-2 border-dashed border-citrus/80" />
      </div>
    </div>

    <aside class="flex flex-col justify-between rounded-md border border-mint bg-white p-5">
      <div>
        <p class="text-sm font-semibold uppercase tracking-wide text-moss">Preview</p>
        <h2 class="mt-2 break-words text-2xl font-bold text-ink">{{ filename }}</h2>
        <p class="mt-3 text-sm text-moss">
          The dashed guide should sit inside the photo edges. Replace the image if
          the keyboard is cropped or heavily obscured.
        </p>
      </div>

      <div class="mt-6 grid gap-3">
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
