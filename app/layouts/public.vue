<script setup lang="ts">
const route = useRoute()
const minimal = computed(() => route.path === '/login' || route.path === '/register')
</script>

<template>
  <div>
    <a class="skip-link" href="#main">Перейти к содержимому</a>
    <PublicHeader :minimal="minimal" />
    <main id="main" class="container page" tabindex="-1">
      <slot />
    </main>
    <footer v-if="!minimal" class="site-footer">
      <div class="container site-footer__bar">
        <span>WorkFlow © 2026</span>
        <span><NuxtLink to="/help">Помощь</NuxtLink> · <NuxtLink to="/help#faq">FAQ</NuxtLink></span>
      </div>
    </footer>
  </div>
</template>
