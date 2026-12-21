<template>
  <div role="status" aria-live="polite">
    <p class="muted skeleton-note">Загружаем заявку...</p>
    <div class="detail-layout" aria-hidden="true">
      <div class="detail-main">
        <div class="panel"><div class="skel skel--title" /><div class="skel" /><div class="skel" /></div>
        <div class="panel">
          <div class="skel skel--title" />
          <div v-for="n in 6" :key="n" class="skel" />
        </div>
        <div class="panel"><div class="skel skel--title" /><div class="skel" /><div class="skel" /></div>
      </div>
      <div class="detail-side">
        <div class="panel">
          <div class="skel skel--title" />
          <div v-for="n in 8" :key="n" class="skel" />
        </div>
      </div>
    </div>
  </div>
</template>
