import { canManageUsers } from '#shared/utils/permissions'
import { userUpdateSchema } from '#shared/utils/schemas'
import type { UserDto } from '#shared/types/api'

export default defineEventHandler(async (event): Promise<UserDto> => {
  const admin = requireRole(event, canManageUsers)
  const id = idParam(event)
  const body = await parseBody(event, userUpdateSchema)
  const db = await useDb()

  const [target] = await db.query<{ id: number }>('SELECT id FROM users WHERE id = $1', [id])
  if (!target) throw createError({ statusCode: 404, statusMessage: 'Not Found', message: 'Пользователь не найден.' })

  if (id === admin.id && (body.active === false || (body.role !== undefined && body.role !== 'admin'))) {
    throw createError({
      statusCode: 422,
      statusMessage: 'Unprocessable Entity',
      message: 'Нельзя деактивировать себя или снять с себя роль администратора.'
    })
  }

  await db.transaction(async (tx) => {
    if (body.active !== undefined) await tx.query('UPDATE users SET active = $1 WHERE id = $2', [body.active, id])
    if (body.role !== undefined) await tx.query('UPDATE users SET role = $1 WHERE id = $2', [body.role, id])
    // у деактивированного пользователя сразу пропадают все сессии
    if (body.active === false) await tx.query('DELETE FROM sessions WHERE user_id = $1', [id])
  })

  const [updated] = await db.query<UserDto>(
    `SELECT u.id, u.name, u.email, u.role, u.active, u.customer_id AS "customerId", c.name AS "customerName"
     FROM users u LEFT JOIN customers c ON c.id = u.customer_id WHERE u.id = $1`,
    [id]
  )
  return updated!
})
