import { registerSchema } from '#shared/utils/schemas'
import type { SessionUser } from '#shared/types/api'

export default defineEventHandler(async (event) => {
  const body = await parseBody(event, registerSchema)
  const db = await useDb()

  const [existing] = await db.query('SELECT 1 FROM users WHERE email = $1', [body.email])
  if (existing) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Conflict',
      message: 'Пользователь с такой почтой уже зарегистрирован.'
    })
  }

  const passwordHash = await hashPassword(body.password)

  const user = await db.transaction(async (tx) => {
    // компания находится по названию, а если такой нет, создаётся
    const [found] = await tx.query<{ id: number; name: string }>(
      'SELECT id, name FROM customers WHERE lower(name) = lower($1)',
      [body.company]
    )
    const customer =
      found ?? (await tx.query<{ id: number; name: string }>('INSERT INTO customers (name) VALUES ($1) RETURNING id, name', [body.company]))[0]!

    const [created] = await tx.query<{ id: number }>(
      `INSERT INTO users (email, name, password_hash, role, customer_id)
       VALUES ($1, $2, $3, 'client', $4) RETURNING id`,
      [body.email, body.name, passwordHash, customer.id]
    )
    return {
      id: created!.id,
      name: body.name,
      email: body.email,
      role: 'client',
      customerId: customer.id,
      customerName: customer.name
    } satisfies SessionUser
  })

  await createSession(event, user.id)
  setResponseStatus(event, 201)
  return user
})
