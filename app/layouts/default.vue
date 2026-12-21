<script setup lang="ts">
const { density } = useUser()
</script>

<template>
  <div :class="`density-${density}`">
    <a class="skip-link" href="#main">Перейти к содержимому</a>
    <AppHeader />
    <main id="main" class="container page" tabindex="-1">
      <slot />
    </main>
  </div>
</template>
