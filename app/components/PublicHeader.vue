<script setup lang="ts">
defineProps<{ minimal?: boolean }>()

const route = useRoute()

const links = [
  { to: '/', label: 'Главная', mark: true },
  { to: '/#features', label: 'Статьи', mark: false },
  { to: '/help', label: 'Помощь', mark: true },
  { to: '/help#faq', label: 'FAQ', mark: false }
]

const menuOpen = ref(false)
const burger = ref<HTMLButtonElement | null>(null)

watch(() => route.fullPath, () => {
  menuOpen.value = false
})

function onEscape() {
  if (!menuOpen.value) return
  menuOpen.value = false
  burger.value?.focus()
}

function onArrows(e: KeyboardEvent) {
  const items = Array.from((e.currentTarget as HTMLElement).querySelectorAll<HTMLAnchorElement>('a'))
  const current = items.indexOf(document.activeElement as HTMLAnchorElement)
  if (current === -1) return

  let next = -1
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (current + 1) % items.length
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (current - 1 + items.length) % items.length
  else if (e.key === 'Home') next = 0
  else if (e.key === 'End') next = items.length - 1

  if (next >= 0) {
    e.preventDefault()
    items[next]?.focus()
  }
}
</script>

<template>
  <header class="site-header" @keydown.esc="onEscape">
    <div class="container site-header__bar">
      <NuxtLink to="/" class="logo">WorkFlow</NuxtLink>

      <template v-if="!minimal">
        <nav class="nav" aria-label="Основное меню" @keydown="onArrows">
          <NuxtLink v-for="l in links" :key="l.to" :to="l.to" class="nav__link" exact-active-class="is-active" :class="{ 'no-mark': !l.mark }">
            {{ l.label }}
          </NuxtLink>
        </nav>

        <div class="header-tools">
          <NuxtLink to="/login" class="btn btn--secondary btn--sm">Войти</NuxtLink>
          <button
            ref="burger"
            type="button"
            class="icon-btn burger"
            aria-controls="public-menu"
            :aria-expanded="menuOpen"
            :aria-label="menuOpen ? 'Закрыть меню' : 'Открыть меню'"
            @click="menuOpen = !menuOpen"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path v-if="!menuOpen" d="M4 7h16M4 12h16M4 17h16" />
              <path v-else d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
      </template>
    </div>

    <nav v-if="menuOpen && !minimal" id="public-menu" class="menu-panel" aria-label="Мобильное меню" @keydown="onArrows">
      <NuxtLink v-for="l in links" :key="l.to" :to="l.to" class="nav__link" exact-active-class="is-active" :class="{ 'no-mark': !l.mark }">
        {{ l.label }}
      </NuxtLink>
    </nav>
  </header>
</template>
