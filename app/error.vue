<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()

const view = computed(() => {
  if (props.error.statusCode === 403) {
    return { code: '403', title: 'Нет доступа', text: 'Эта страница недоступна вашей роли.' }
  }
  if (props.error.statusCode === 404) {
    return { code: '404', title: 'Страница не найдена', text: 'Проверьте адрес или вернитесь к заявкам.' }
  }
  return { code: 'Ошибка', title: 'Что-то пошло не так', text: 'Попробуйте вернуться к заявкам и повторить действие.' }
})

useHead({ title: computed(() => `${view.value.title}: WorkFlow`) })
</script>

<template>
  <div class="error-page">
    <main>
      <div class="error-page__code">{{ view.code }}</div>
      <h1>{{ view.title }}</h1>
      <p>{{ view.text }}</p>
      <button type="button" class="btn btn--primary" @click="clearError({ redirect: '/requests' })">
        Вернуться к заявкам
      </button>
    </main>
  </div>
</template>
