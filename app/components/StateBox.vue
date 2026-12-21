<script setup lang="ts">
defineProps<{ icon: 'empty' | 'error' | 'search'; title: string; text: string }>()
</script>

<template>
  <div class="state-box" :role="icon === 'error' ? 'alert' : 'status'">
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <template v-if="icon === 'error'">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5" />
        <path d="M12 7.8v.01" />
      </template>
      <template v-else-if="icon === 'search'">
        <circle cx="11" cy="11" r="6" />
        <path d="M16 16l4 4" />
      </template>
      <template v-else>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M3 8l9 6 9-6" />
      </template>
    </svg>
    <h2>{{ title }}</h2>
    <p>{{ text }}</p>
    <slot />
  </div>
</template>
