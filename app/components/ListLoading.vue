<template>
  <div class="loading-box" role="status" aria-live="polite">
    <p>Загружаем заявки...</p>
    <div aria-hidden="true">
      <div v-for="n in 6" :key="n" class="loading-row">
        <span>—</span><span>—</span><span>—</span>
      </div>
    </div>
  </div>
</template>
