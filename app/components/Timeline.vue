<script setup lang="ts">
import type { TimelineEvent } from '~/types/models'

defineProps<{ events: TimelineEvent[] }>()
</script>

<template>
  <ol class="timeline">
    <li v-for="e in events" :key="e.id">
      <time :datetime="e.createdAt">{{ formatTime(e.createdAt) }}</time>
      <span>{{ e.text }}</span>
    </li>
  </ol>
</template>
