<script setup lang="ts">
const route = useRoute()
const { user, role, initials } = useUser()

const links = computed(() => [
  { to: '/dashboard', label: 'Обзор' },
  { to: '/requests', label: 'Заявки' },
  ...(canManageUsers(role.value) ? [{ to: '/users', label: 'Пользователи' }] : [])
])

const menuOpen = ref(false)
const bellOpen = ref(false)
const burger = ref<HTMLButtonElement | null>(null)
const bell = ref<HTMLButtonElement | null>(null)

watch(() => route.fullPath, () => {
  menuOpen.value = false
  bellOpen.value = false
})

function onEscape() {
  if (bellOpen.value) {
    bellOpen.value = false
    bell.value?.focus()
  } else if (menuOpen.value) {
    menuOpen.value = false
    burger.value?.focus()
  }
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
      <NuxtLink to="/dashboard" class="logo">WorkFlow</NuxtLink>

      <nav class="nav" aria-label="Основное меню" @keydown="onArrows">
        <NuxtLink v-for="l in links" :key="l.to" :to="l.to" class="nav__link" active-class="is-active">
          {{ l.label }}
        </NuxtLink>
      </nav>

      <div class="header-tools">
        <div class="tools-wrap">
          <button
            ref="bell"
            type="button"
            class="icon-btn"
            aria-label="Уведомления"
            aria-haspopup="true"
            :aria-expanded="bellOpen"
            @click="bellOpen = !bellOpen"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 16V11a6 6 0 0112 0v5l1.5 2h-15z" />
              <path d="M10 21h4" />
            </svg>
          </button>
          <div v-if="bellOpen" class="popover" role="region" aria-label="Уведомления">Новых уведомлений нет.</div>
        </div>

        <NuxtLink to="/profile" class="avatar" :aria-label="`Профиль: ${user.name}`">{{ initials }}</NuxtLink>
        <span class="role">{{ roleLabels[user.role] }}</span>

        <button
          ref="burger"
          type="button"
          class="icon-btn burger"
          aria-controls="mobile-menu"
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
    </div>

    <nav v-if="menuOpen" id="mobile-menu" class="menu-panel" aria-label="Мобильное меню" @keydown="onArrows">
      <NuxtLink v-for="l in links" :key="l.to" :to="l.to" class="nav__link" active-class="is-active">
        {{ l.label }}
      </NuxtLink>
      <NuxtLink to="/profile" class="nav__link" active-class="is-active">Профиль</NuxtLink>
    </nav>
  </header>
</template>
