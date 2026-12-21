const PUBLIC = new Set(['/api/auth/login', '/api/auth/register'])

// все адреса /api закрыты, пока нет действующей сессии
export default defineEventHandler(async (event) => {
  const path = getRequestURL(event).pathname
  if (!path.startsWith('/api/') || PUBLIC.has(path)) return

  const user = await loadSessionUser(event)
  if (user) {
    event.context.user = user
    return
  }

  const hadCookie = Boolean(getCookie(event, SESSION_COOKIE))
  if (hadCookie) deleteCookie(event, SESSION_COOKIE, { path: '/' })

  throw createError({
    statusCode: 401,
    statusMessage: 'Unauthorized',
    message: hadCookie ? 'Сессия истекла. Войдите снова, чтобы продолжить работу.' : 'Требуется вход.',
    data: { reason: hadCookie ? 'expired' : 'unauthenticated' }
  })
})
