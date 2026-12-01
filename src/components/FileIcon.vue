<script setup lang="ts">
import { computed } from 'vue'
import { Icon } from '@iconify/vue'
import { getFileIcon } from '../utils/fileIcons'

const props = defineProps<{
  path: string
}>()

const icon = computed(() => getFileIcon(props.path))
</script>

<template>
  <Icon :icon="icon" class="file-type-icon" aria-hidden="true" />
</template>

<style scoped>
.file-type-icon {
  display: block;
  width: var(--size-file-icon);
  height: var(--size-file-icon);
  flex-shrink: 0;
}
</style>
