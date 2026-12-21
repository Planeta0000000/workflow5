import type { Role } from '#shared/utils/constants'
import { useSessionStore } from '~/stores/session'
import { decideAccess } from '~/utils/auth-guard'

declare module '#app' {
  interface PageMeta {
    roles?: Role[]
  }
}

// сессию стоит перепроверить, если с прошлой проверки прошло больше этого времени
const RECHECK_MS = 30_000

export default defineNuxtRouteMiddleware(async (to) => {
  const session = useSessionStore()

  if (!session.loaded) await session.fetchMe(useRequestFetch())
  // страница могла лежать в истории или во вкладке, пока сессию завершили в другом месте
  else if (import.meta.client && session.user && Date.now() - session.checkedAt > RECHECK_MS) await session.fetchMe()

  const decision = decideAccess({
    path: to.path,
    fullPath: to.fullPath,
    user: session.user,
    expired: session.expired,
    roles: to.meta.roles
  })

  if (decision.type === 'allow') return
  if (decision.type === 'dashboard') return navigateTo('/dashboard')
  if (decision.type === 'forbidden') {
    return abortNavigation(
      createError({ statusCode: 403, statusMessage: 'Forbidden', message: 'Эта страница недоступна вашей роли.', fatal: true })
    )
  }

  session.expired = false
  return navigateTo({
    path: '/login',
    query: { ...(decision.reason ? { reason: decision.reason } : {}), redirect: decision.redirect }
  })
})
