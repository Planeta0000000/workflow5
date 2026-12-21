<script setup lang="ts">
definePageMeta({ layout: 'public' })
useHead({ title: 'Помощь: WorkFlow' })

const faq = [
  {
    q: 'Как создать заявку?',
    a: 'Откройте раздел «Заявки», нажмите «Создать заявку», заполните название, клиента, приоритет и описание.'
  },
  {
    q: 'Как назначить исполнителя?',
    a: 'Откройте заявку и выберите исполнителя в блоке «Параметры». После сохранения статус заявки сменится на «Назначена».'
  },
  {
    q: 'Куда сохраняются данные?',
    a: 'Это учебная версия без сервера. Данные хранятся в памяти браузера и пропадают после перезагрузки страницы.'
  },
  {
    q: 'Как найти нужную заявку?',
    a: 'В списке есть поиск по номеру и названию, а также фильтры по статусу, приоритету и назначению.'
  }
]
</script>

<template>
  <div>
    <header class="page-head">
      <h1>Помощь</h1>
      <p>Короткие ответы на частые вопросы о работе с заявками.</p>
    </header>

    <section id="faq" aria-labelledby="faq-title">
      <h2 id="faq-title" class="section-title" style="margin-top: 0">FAQ</h2>
      <div class="help-list">
        <details v-for="item in faq" :key="item.q">
          <summary>{{ item.q }}</summary>
          <p>{{ item.a }}</p>
        </details>
      </div>
    </section>
  </div>
</template>
