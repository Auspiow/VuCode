<script setup lang="ts">
defineProps<{
  title: string
  description: string
}>()
</script>

<template>
  <header class="app-header">
    <div class="brand-row">
      <h1 class="brand-title">{{ title }}</h1>
      <slot />
    </div>
    <p class="brand-tagline">{{ description }}</p>
  </header>
</template>

<style scoped>
.app-header {
  padding: var(--space-6) 0 var(--space-5);
  border-bottom: 1px solid var(--color-border);
}

.brand-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2) var(--space-5);
}

.brand-title {
  font-family: var(--font-heading);
  font-size: var(--text-display);
  font-weight: var(--weight-regular);
  line-height: var(--leading-tight);
  letter-spacing: var(--tracking-tight);
  color: var(--color-text);
}

.brand-tagline {
  margin-top: var(--space-2);

  font-family: var(--font-editorial);
  font-size: var(--text-subtitle);
  font-weight: var(--weight-regular);
  font-style: italic;
  line-height: 1.4;

  color: var(--color-text-muted);
}
</style>
