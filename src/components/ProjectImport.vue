<script setup lang="ts">
import { onMounted, ref } from 'vue'

defineProps<{ status: string; error: string; hasProject: boolean }>()

const emit = defineEmits<{
  folder: [files: File[]]
  zip: [file: File]
  example: []
  clear: []
  cancel: []
}>()

const folderInput = ref<HTMLInputElement | null>(null)
const zipInput = ref<HTMLInputElement | null>(null)
const folderSupported = ref(false)

onMounted(() => {
  folderSupported.value = 'webkitdirectory' in document.createElement('input')
})

function onFolderChange(event: Event) {
  const input = event.currentTarget
  if (!(input instanceof HTMLInputElement)) return

  const files = Array.from(input.files ?? [])
  input.value = ''
  if (files.length) emit('folder', files)
}

function onZipChange(event: Event) {
  const input = event.currentTarget
  if (!(input instanceof HTMLInputElement)) return

  const file = input.files?.[0]
  input.value = ''
  if (file) emit('zip', file)
}
</script>

<template>
  <div class="project-import">
    <div class="project-actions">
      <template v-if="folderSupported">
        <input ref="folderInput" type="file" webkitdirectory hidden @change="onFolderChange" />
        <button class="open-folder" type="button" @click="folderInput?.click()">Open folder</button>
      </template>

      <input
        ref="zipInput"
        type="file"
        accept=".zip,application/zip"
        hidden
        @change="onZipChange"
      />
      <button type="button" @click="zipInput?.click()">Import ZIP</button>
      <button type="button" @click="emit('example')">Load example</button>
      <button v-if="hasProject" type="button" @click="emit('clear')">Clear project</button>
      <button v-if="status" type="button" @click="emit('cancel')">Cancel</button>
    </div>

    <p v-if="status" role="status">{{ status }}</p>
    <p v-if="error" role="alert">Import failed. {{ error }}</p>
  </div>
</template>

<style scoped>
.project-import {
  min-width: 0;
}

.project-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.project-actions button {
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  font-size: var(--text-xs);
}

.project-actions .open-folder {
  border-color: var(--color-primary);
  color: var(--color-selected-text);
}

.project-actions button:hover {
  background: var(--color-hover);
}

.project-import p {
  margin-top: var(--space-2);
  color: var(--color-text-muted);
  font-size: var(--text-xs);
  overflow-wrap: anywhere;
}
</style>
