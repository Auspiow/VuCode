<script setup lang="ts">
import ToolbarDropdown from './ToolbarDropdown.vue'

defineProps<{ types: { extension: string; count: number }[] }>()
const selected = defineModel<string[]>({ required: true })
</script>

<template>
  <ToolbarDropdown align="end" class="file-type-filter">
    <template #label>
      File types<span v-if="selected.length"> ({{ selected.length }})</span>
    </template>
    <fieldset class="type-options">
      <legend class="visually-hidden">Filter by file type</legend>
      <button type="button" class="clear-types" :disabled="!selected.length" @click="selected = []">
        Clear all
      </button>
      <div class="type-list">
        <label v-for="{ extension, count } in types" :key="extension" class="type-option">
          <input v-model="selected" type="checkbox" :value="extension" />
          <span>{{ extension || 'No extension' }}</span>
          <span class="type-count" :aria-label="`${count} files`">{{ count }}</span>
        </label>
      </div>
    </fieldset>
  </ToolbarDropdown>
</template>

<style scoped>
.file-type-filter {
  width: 136px;
  flex: none;
}

.type-options {
  min-inline-size: 168px;
  margin: 0;
  padding: 0;
  border: 0;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.clear-types,
.type-option {
  width: 100%;
  padding: var(--space-1) var(--space-2);
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  text-align: left;
}

.clear-types:not(:disabled):hover,
.type-option:hover {
  background: var(--color-hover);
}

.clear-types:disabled {
  color: var(--color-text-muted);
  cursor: default;
}

.type-list {
  max-height: min(44vh, 280px);
  overflow: auto;
  overscroll-behavior: contain;
}

.type-option {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 27px;
  cursor: pointer;
}

.type-option input {
  flex: none;
  margin: 0;
  accent-color: var(--color-primary);
}

.type-count {
  margin-inline-start: auto;
  color: var(--color-text-muted);
}
</style>
