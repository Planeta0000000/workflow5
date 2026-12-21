<script setup lang="ts">
import type { SummaryDto } from '#shared/types/api'

defineProps<{ summary: SummaryDto }>()
</script>

<template>
  <div class="stats">
    <StatCard label="Новые заявки" :value="summary.new" hint="Ожидают назначения" />
    <StatCard label="В работе" :value="summary.inProgress" hint="Назначены исполнителям" />
    <StatCard label="Ожидают ответа" :value="summary.waiting" hint="Нужна информация" />
    <StatCard label="Решены" :value="summary.resolved" hint="За эту неделю" />
  </div>
</template>
