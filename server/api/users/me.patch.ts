import { profileSchema } from '#shared/utils/schemas'
import type { SessionUser } from '#shared/types/api'

export default defineEventHandler(async (event): Promise<SessionUser> => {
  const user = requireUser(event)
  const body = await parseBody(event, profileSchema)
  const db = await useDb()

  const [taken] = await db.query('SELECT 1 FROM users WHERE email = $1 AND id <> $2', [body.email, user.id])
  if (taken) {
    throw createError({ statusCode: 409, statusMessage: 'Conflict', message: 'Эта почта уже занята другим пользователем.' })
  }

  await db.query('UPDATE users SET name = $1, email = $2 WHERE id = $3', [body.name, body.email, user.id])
  return { ...user, name: body.name, email: body.email }
})
