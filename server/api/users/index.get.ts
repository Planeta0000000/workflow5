import { ROLES } from '#shared/utils/constants'
import { canListUsers } from '#shared/utils/permissions'
import type { ListResponse, UserDto } from '#shared/types/api'

const usersSelect = `
  SELECT u.id, u.name, u.email, u.role, u.active,
    u.customer_id AS "customerId", c.name AS "customerName"
  FROM users u LEFT JOIN customers c ON c.id = u.customer_id`

export default defineEventHandler(async (event): Promise<ListResponse<UserDto>> => {
  requireRole(event, canListUsers)

  const role = getQuery(event).role
  const db = await useDb()

  if (typeof role === 'string') {
    if (!(ROLES as readonly string[]).includes(role)) {
      throw createError({ statusCode: 422, statusMessage: 'Unprocessable Entity', message: 'Неизвестная роль.' })
    }
    return { items: await db.query<UserDto>(`${usersSelect} WHERE u.role = $1 ORDER BY u.name`, [role]) }
  }
  return { items: await db.query<UserDto>(`${usersSelect} ORDER BY u.role, u.name`) }
})
