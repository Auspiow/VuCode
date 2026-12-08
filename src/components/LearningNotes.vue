<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'

const props = defineProps<{ isExample: boolean; path: string | null }>()

const NOTE_PREFIX = 'vucode:note:v1:'
const collection = ref('')
const note = ref('')
const error = ref('')

const noteKey = computed(() => {
  if (!props.path || (!props.isExample && !collection.value)) return null

  const namespace = props.isExample ? 'example' : `local:${collection.value}`
  return NOTE_PREFIX + JSON.stringify([namespace, props.path])
})

function loadNote() {
  note.value = ''
  error.value = ''
  if (!noteKey.value) return

  try {
    note.value = localStorage.getItem(noteKey.value) ?? ''
  } catch {
    error.value = 'Could not read notes from browser storage.'
  }
}

function saveNote(value: string) {
  const key = noteKey.value
  if (!key) return

  note.value = value
  try {
    if (value) localStorage.setItem(key, value)
    else localStorage.removeItem(key)
    error.value = ''
  } catch {
    error.value = 'Could not save changes to browser storage.'
  }
}

function clearNotes() {
  if (!window.confirm('Delete all VuCode learning notes from this browser?')) return

  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(NOTE_PREFIX)) localStorage.removeItem(key)
    }
    loadNote()
  } catch {
    error.value = 'Could not clear notes from browser storage.'
  }
}

function syncNote(event: StorageEvent) {
  if (event.key === null || event.key === noteKey.value) loadNote()
}

watch(noteKey, loadNote, { immediate: true })
onMounted(() => window.addEventListener('storage', syncNote))
onUnmounted(() => window.removeEventListener('storage', syncNote))
</script>

<template>
  <div class="learning-notes">
    <label v-if="!isExample" class="collection-label">
      Note collection ID
      <input v-model.trim="collection" type="text" maxlength="120" />
      <small>Reuse this ID when you import the same project again.</small>
    </label>

    <label class="note-label">
      <span>{{ path ?? 'Select a file to add a note.' }}</span>
      <textarea
        :value="note"
        :disabled="!noteKey"
        aria-label="File learning notes"
        aria-describedby="notes-storage-hint"
        rows="9"
        maxlength="10000"
        @input="saveNote(($event.target as HTMLTextAreaElement).value)"
      />
    </label>
    <p id="notes-storage-hint">Notes and their file paths are stored in this browser.</p>
    <p v-if="error" class="notes-error" role="alert">{{ error }}</p>

    <div class="notes-actions">
      <button type="button" :disabled="!note" @click="saveNote('')">Delete note</button>
      <button type="button" @click="clearNotes">Clear all notes</button>
    </div>
  </div>
</template>

<style scoped>
.learning-notes {
  display: grid;
  gap: var(--space-3);
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
}

.collection-label,
.note-label {
  display: grid;
  gap: var(--space-1);
  min-width: 0;
  overflow-wrap: anywhere;
}

.collection-label input {
  width: min(100%, 300px);
}

.learning-notes :is(input, textarea, button) {
  padding: var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.note-label textarea {
  width: 100%;
  resize: vertical;
}

.notes-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.learning-notes button:disabled {
  cursor: default;
  opacity: 0.55;
}

.learning-notes small,
.learning-notes p {
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}

.learning-notes .notes-error {
  color: var(--color-text);
}
</style>
