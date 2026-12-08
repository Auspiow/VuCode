<script setup lang="ts">
import { ChevronDown } from '@lucide/vue'
import { onMounted, onUnmounted, ref, useId, useTemplateRef } from 'vue'

defineProps<{ align?: 'start' | 'end' }>()

const root = useTemplateRef<HTMLElement>('root')
const trigger = useTemplateRef<HTMLButtonElement>('trigger')
const open = ref(false)
const panelId = useId()

function close() {
  open.value = false
  trigger.value?.focus()
}

function onEscape(event: KeyboardEvent) {
  if (!open.value) return
  event.preventDefault()
  event.stopPropagation()
  close()
}

function dismissOutside(event: Event) {
  if (open.value && event.target instanceof Node && !root.value?.contains(event.target)) {
    open.value = false
  }
}

onMounted(() => {
  document.addEventListener('pointerdown', dismissOutside)
  document.addEventListener('focusin', dismissOutside)
})

onUnmounted(() => {
  document.removeEventListener('pointerdown', dismissOutside)
  document.removeEventListener('focusin', dismissOutside)
})
</script>

<template>
  <div ref="root" class="toolbar-dropdown" @keydown.esc="onEscape">
    <button
      ref="trigger"
      type="button"
      class="dropdown-trigger"
      :aria-expanded="open"
      :aria-controls="panelId"
      @click="open = !open"
    >
      <span><slot name="label" /></span>
      <ChevronDown class="dropdown-chevron" aria-hidden="true" />
    </button>
    <div
      v-show="open"
      :id="panelId"
      class="dropdown-panel"
      :class="{ 'align-end': align === 'end' }"
    >
      <slot :close="close" />
    </div>
  </div>
</template>

<style scoped>
.toolbar-dropdown {
  position: relative;
  min-width: 0;
}

.dropdown-trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  width: 100%;
  min-height: 34px;
  padding: var(--space-1) var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  font-size: var(--text-xs);
  white-space: nowrap;
}

.dropdown-trigger:hover,
.dropdown-trigger[aria-expanded='true'] {
  border-color: var(--color-text-muted);
}

.dropdown-chevron {
  width: 14px;
  height: 14px;
  flex: none;
  color: var(--color-text-muted);
}

.dropdown-trigger[aria-expanded='true'] .dropdown-chevron {
  transform: rotate(180deg);
}

.dropdown-panel {
  position: absolute;
  z-index: 10;
  inset-block-start: calc(100% + var(--space-1));
  inset-inline-start: 0;
  width: max-content;
  min-width: 100%;
  padding: var(--space-1);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: 0 8px 22px rgb(0 0 0 / 30%);
  font-size: var(--text-xs);
}

.align-end {
  inset-inline: auto 0;
}
</style>
