import { defineStore } from 'pinia'

export type Density = 'comfortable' | 'compact'

const KEY = 'workflow:preferences'

// настройки интерфейса, которыми пользуются шапка страницы, список и профиль
export const usePreferencesStore = defineStore('preferences', () => {
  const density = ref<Density>('comfortable')
  const hydrated = ref(false)

  function hydrate() {
    if (hydrated.value) return
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null')
      if (saved?.density === 'compact' || saved?.density === 'comfortable') density.value = saved.density
    } catch {
      // повреждённое значение просто игнорируется
    }
    hydrated.value = true
  }

  watch(density, (value) => {
    if (!hydrated.value) return
    try {
      localStorage.setItem(KEY, JSON.stringify({ density: value }))
    } catch {
      // хранилище может быть недоступно
    }
  })

  return { density, hydrate }
})
