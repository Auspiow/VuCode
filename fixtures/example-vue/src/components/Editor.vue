<script setup lang="ts">
import { project } from '../stores/project'
import { formatName } from '../utils/format'

const title = formatName(project.name)
</script>

<template>
  <section>
    <h2>{{ title }}</h2>
  </section>
</template>