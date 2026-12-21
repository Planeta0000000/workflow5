<script setup lang="ts">
import type { RequestPriority } from '~/types/models'

defineProps<{ priority: RequestPriority }>()
</script>

<template>
  <span class="prio" :class="`prio--${priority}`">
    <svg viewBox="0 0 14 14" aria-hidden="true">
      <template v-if="priority === 'high'">
        <path d="M3 7l4-4 4 4" />
        <path d="M3 11l4-4 4 4" />
      </template>
      <template v-else-if="priority === 'critical'">
        <path d="M7 1.8L13 12H1z" />
        <path d="M7 5.6v3" />
        <path d="M7 10.4v.01" />
      </template>
      <template v-else-if="priority === 'normal'">
        <path d="M3 5h8" />
        <path d="M3 9h8" />
      </template>
      <path v-else d="M3 5l4 4 4-4" />
    </svg>
    {{ priorityLabels[priority] }}
  </span>
</template>
