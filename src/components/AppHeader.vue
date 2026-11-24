<script setup lang="ts">
defineProps<{
  title: string
  description: string
}>()
</script>

<template>
  <header class="app-header">
    <h1>{{ title }}</h1>
    <p>{{ description }}</p>
  </header>
</template>

<style scoped>
.app-header {
  padding: 24px 0;
  border-bottom: 1px solid #30363d;
}

h1 {
  margin: 0;
  color: #42b883;
}

p {
  margin: 8px 0 0;
  color: #8b949e;
}
</style>