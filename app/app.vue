<script setup lang="ts">
import { usePreferencesStore } from '~/stores/preferences'

// сохранённая плотность списка читается после монтирования, чтобы разметка на сервере и в браузере совпала
const preferences = usePreferencesStore()

onMounted(() => {
  preferences.hydrate()
})
</script>

<template>
  <NuxtRouteAnnouncer />
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
