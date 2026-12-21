import { useSessionStore } from '~/stores/session'
import { isSessionEndEvent } from '~/utils/session-sync'

// сессия могла закончиться, пока вкладка была в фоне или лежала в кэше «Назад»
export default defineNuxtPlugin(() => {
  const session = useSessionStore()
  const router = useRouter()

  async function recheck() {
    if (!session.user) return
    await session.fetchMe()
    // если сессии больше нет, защита маршрута отправит на вход
    if (!session.user) {
      await router.replace({ path: '/login', query: { redirect: router.currentRoute.value.fullPath } })
    }
  }

  // вышли в другой вкладке
  window.addEventListener('storage', (event) => {
    if (!isSessionEndEvent(event) || !session.user) return
    session.clear()
    router.replace('/login')
  })

  // страница вернулась из bfcache по кнопке «Назад» и показывает закрытые данные
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) recheck()
  })

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') recheck()
  })
})
