<script setup lang="ts">
const emit = defineEmits<{
  selected: [file: File]
}>()

function handleChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) {
    emit('selected', file)
  }
  input.value = ''
}
</script>

<template>
  <div class="min-w-0 rounded-md border border-dashed border-moss bg-white p-4 text-center sm:p-6">
    <p class="text-lg font-semibold text-ink">Choose a keyboard photo</p>
    <p class="mx-auto mt-2 max-w-xl text-sm text-moss">
      Use a JPEG, PNG, or WebP image. Real analysis sends the selected image to
      the local backend, which forwards it to OpenAI.
    </p>

    <div class="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
      <label class="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-md bg-ink px-5 py-3 text-sm font-semibold text-white transition hover:bg-moss">
        Upload image
        <input
          class="sr-only"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          @change="handleChange"
        />
      </label>
      <label class="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-md border border-moss px-5 py-3 text-sm font-semibold text-ink transition hover:bg-mint">
        Use camera
        <input
          class="sr-only"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          @change="handleChange"
        />
      </label>
    </div>
  </div>
</template>
