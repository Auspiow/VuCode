<script setup lang="ts">
import { onMounted, ref } from 'vue'
import ToolbarDropdown from './ToolbarDropdown.vue'

defineProps<{ busy: boolean; hasProject: boolean }>()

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

function runAction(close: () => void, action: () => void) {
  close()
  action()
}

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
  <ToolbarDropdown>
    <template #label>Project</template>
    <template #default="{ close }">
      <div class="project-actions">
        <template v-if="folderSupported">
          <input ref="folderInput" type="file" webkitdirectory hidden @change="onFolderChange" />
          <button type="button" @click="runAction(close, () => folderInput?.click())">
            Open folder
          </button>
        </template>

        <input
          ref="zipInput"
          type="file"
          accept=".zip,application/zip"
          hidden
          @change="onZipChange"
        />
        <button type="button" @click="runAction(close, () => zipInput?.click())">Import ZIP</button>
        <button type="button" @click="runAction(close, () => emit('example'))">Load example</button>
        <button v-if="hasProject" type="button" @click="runAction(close, () => emit('clear'))">
          Clear project
        </button>
        <button v-if="busy" type="button" @click="runAction(close, () => emit('cancel'))">
          Cancel import
        </button>
      </div>
    </template>
  </ToolbarDropdown>
</template>

<style scoped>
.project-actions {
  display: grid;
  min-width: 144px;
}

.project-actions button {
  padding: var(--space-1) var(--space-2);
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  text-align: left;
}

.project-actions button:hover {
  background: var(--color-hover);
}
</style>
