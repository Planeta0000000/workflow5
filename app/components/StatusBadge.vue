<script setup lang="ts">
import type { RequestStatus } from '~/types/models'

defineProps<{ status: RequestStatus }>()
</script>

<template>
  <span class="badge" :class="`badge--${status}`">{{ statusLabels[status] }}</span>
</template>
