<script setup lang="ts">
defineProps<{ page: number; totalPages: number; total: number; from: number; to: number }>()
const emit = defineEmits<{ 'update:page': [value: number] }>()
</script>

<template>
  <nav class="pagination" aria-label="Страницы списка">
    <p class="pagination__info" aria-live="polite">Показано {{ from }}–{{ to }} из {{ total }}</p>
    <div class="pagination__buttons">
      <button type="button" class="btn btn--secondary btn--sm" :disabled="page <= 1" @click="emit('update:page', page - 1)">
        Назад
      </button>
      <button
        v-for="n in totalPages"
        :key="n"
        type="button"
        class="btn btn--sm page-btn"
        :class="{ 'is-current': n === page }"
        :aria-current="n === page ? 'page' : undefined"
        :aria-label="`Страница ${n}`"
        @click="emit('update:page', n)"
      >
        {{ n }}
      </button>
      <button type="button" class="btn btn--secondary btn--sm" :disabled="page >= totalPages" @click="emit('update:page', page + 1)">
        Далее
      </button>
    </div>
  </nav>
</template>
