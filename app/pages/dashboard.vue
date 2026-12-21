<script setup lang="ts">
useHead({ title: 'Обзор: WorkFlow' })

const { page, loading, error, retry } = useLatestRequests()
</script>

<template>
  <div>
    <header class="page-head">
      <h1>Обзор</h1>
      <p>Обзор работы поддержки</p>
    </header>

    <NoticeBanner />

    <StatsRow v-if="page" :summary="page.summary" />

    <section aria-labelledby="latest-title">
      <h2 id="latest-title" class="section-title">Последние заявки</h2>
      <NuxtLink to="/requests" class="btn btn--primary">Все заявки</NuxtLink>

      <div style="margin-top: 16px">
        <ListLoading v-if="loading" />
        <StateBox v-else-if="error" icon="error" :title="error.title" :text="error.text">
          <button type="button" class="btn btn--primary" @click="retry">Повторить загрузку</button>
        </StateBox>
        <RequestTable v-else-if="page" :items="page.items" />
      </div>
    </section>
  </div>
</template>
