<script setup lang="ts">
definePageMeta({ layout: 'public' })
useHead({ title: 'WorkFlow: поддержка, в которой ничего не теряется' })

const steps = ['Создайте заявку', 'Назначьте исполнителя', 'Подтвердите решение']
const features = [
  { title: 'Все обращения рядом', text: 'Статусы, приоритеты и история общения.' },
  { title: 'Понятная ответственность', text: 'У каждой заявки есть исполнитель.' },
  { title: 'Контроль сроков', text: 'Сроки реакции и решения всегда видны.' }
]
</script>

<template>
  <div>
    <section class="hero">
      <div>
        <p class="eyebrow">ЗАЯВКИ · КОМАНДА · РЕЗУЛЬТАТ</p>
        <h1>Поддержка, в которой ничего не теряется</h1>
        <p class="hero__lead">
          От первого обращения до решения: управляйте заявками, назначайте исполнителей и держите сроки под контролем.
        </p>
        <NuxtLink to="/login" class="btn btn--primary">Начать работу</NuxtLink>
      </div>
      <HeroMark />
    </section>

    <ol class="steps" aria-label="Как это работает">
      <li v-for="(s, i) in steps" :key="s" class="step">
        <span>0{{ i + 1 }}</span>{{ s }}
      </li>
    </ol>

    <section id="features" class="home-section" aria-labelledby="features-title">
      <h2 id="features-title" class="section-title">Одна система для всей команды</h2>
      <ul class="features">
        <li v-for="f in features" :key="f.title" class="feature">
          <h3>{{ f.title }}</h3>
          <p>{{ f.text }}</p>
        </li>
      </ul>
    </section>
  </div>
</template>
