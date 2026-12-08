<script setup lang="ts">
defineProps<{
  title: string
  description: string
}>()
</script>

<template>
  <header class="app-header">
    <h1 class="brand-title">{{ title }}</h1>
    <p class="brand-tagline">{{ description }}</p>
  </header>
</template>

<style scoped>
.app-header {
  display: flex;
  align-items: baseline;
  gap: clamp(12px, 2vw, 24px);
  padding: var(--space-3) 0;
  border-bottom: 1px solid var(--color-border);
}

.brand-title {
  font-family: var(--font-heading);
  font-size: clamp(28px, 4vw, 40px);
  font-weight: var(--weight-regular);
  line-height: var(--leading-tight);
  letter-spacing: var(--tracking-tight);
  color: var(--color-text);
}

.brand-tagline {
  font-family: var(--font-editorial);
  font-size: clamp(16px, 2vw, 20px);
  font-weight: var(--weight-regular);
  font-style: italic;
  line-height: 1.2;

  color: var(--color-text-muted);
}
</style>
