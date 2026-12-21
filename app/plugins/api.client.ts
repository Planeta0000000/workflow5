import { useSessionStore } from '~/stores/session'
import { announceSessionEnd } from '~/utils/session-sync'

// если сервер отвечает 401 посреди работы, значит сессия закончилась
export default defineNuxtPlugin(() => {
  const session = useSessionStore()

  globalThis.$fetch = globalThis.$fetch.create({
    onResponseError({ request, response }) {
      // ответы входа и выхода обрабатывают сами страницы
      const url = String(typeof request === 'string' ? request : (request as Request).url)
      if (url.includes('/api/auth/')) return

      if (response.status === 401 && session.user) {
        session.clear()
        session.expired = false
        announceSessionEnd('expired')
        navigateTo({ path: '/login', query: { reason: 'expired' } })
      }
    }
  })
})
