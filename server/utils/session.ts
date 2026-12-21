import { createHash, randomBytes } from 'node:crypto'
import type { H3Event } from 'h3'
import type { Role } from '#shared/utils/constants'
import type { SessionUser } from '#shared/types/api'

export const SESSION_COOKIE = 'wf_session'
const SESSION_DAYS = 7

const hash = (token: string) => createHash('sha256').update(token).digest('hex')

interface UserRow {
  id: number
  name: string
  email: string
  role: Role
  customerId: number | null
  customerName: string | null
}

export async function createSession(event: H3Event, userId: number) {
  const db = await useDb()
  const token = randomBytes(32).toString('base64url')
  const expires = new Date(Date.now() + SESSION_DAYS * 86400000)

  await db.query('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)', [
    hash(token),
    userId,
    expires.toISOString()
  ])
  await db.query('DELETE FROM sessions WHERE expires_at < now()')

  setCookie(event, SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: getRequestProtocol(event) === 'https',
    path: '/',
    expires
  })
}

export async function destroySession(event: H3Event) {
  const token = getCookie(event, SESSION_COOKIE)
  if (token) {
    const db = await useDb()
    await db.query('DELETE FROM sessions WHERE token_hash = $1', [hash(token)])
  }
  deleteCookie(event, SESSION_COOKIE, { path: '/' })
}

// пользователь по cookie, деактивированные и просроченные сессии не считаются
export async function loadSessionUser(event: H3Event): Promise<SessionUser | null> {
  const token = getCookie(event, SESSION_COOKIE)
  if (!token) return null

  const db = await useDb()
  const [row] = await db.query<UserRow>(
    `SELECT u.id, u.name, u.email, u.role, u.customer_id AS "customerId", c.name AS "customerName"
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     LEFT JOIN customers c ON c.id = u.customer_id
     WHERE s.token_hash = $1 AND s.expires_at > now() AND u.active`,
    [hash(token)]
  )
  return row ?? null
}

export function requireUser(event: H3Event): SessionUser {
  const user = event.context.user
  if (!user) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized', message: 'Требуется вход.' })
  }
  return user
}

export function requireRole(event: H3Event, allowed: (role: Role) => boolean) {
  const user = requireUser(event)
  if (!allowed(user.role)) {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden', message: 'Недостаточно прав для этого действия.' })
  }
  return user
}
