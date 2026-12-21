import { canCreateRequest } from '#shared/utils/permissions'
import { createRequestSchema } from '#shared/utils/schemas'

export default defineEventHandler(async (event) => {
  const user = requireRole(event, canCreateRequest)
  const body = await parseBody(event, createRequestSchema)
  devCommentFailure(event, 'create')
  if (import.meta.dev) await delay(600)
  const db = await useDb()

  // клиент создаёт заявки только от своей компании, оператор и администратор выбирают клиента
  const customerId = user.role === 'client' ? user.customerId : (body.customerId ?? null)
  if (!customerId) {
    throw createError({ statusCode: 422, statusMessage: 'Unprocessable Entity', message: 'Выберите клиента.' })
  }

  const [customer] = await db.query('SELECT 1 FROM customers WHERE id = $1', [customerId])
  const [category] = await db.query('SELECT 1 FROM categories WHERE id = $1', [body.categoryId])
  if (!customer) throw createError({ statusCode: 422, statusMessage: 'Unprocessable Entity', message: 'Такого клиента нет.' })
  if (!category) throw createError({ statusCode: 422, statusMessage: 'Unprocessable Entity', message: 'Такой категории нет.' })

  // ключ клиента делает создание идемпотентным: повторная отправка той же формы возвращает уже созданную заявку
  const created = await db.transaction(async (tx) => {
    const [row] = await tx.query<{ id: number }>(
      `INSERT INTO requests (title, description, status, priority, customer_id, category_id, author_id, deadline, client_key)
       VALUES ($1, $2, 'new', $3, $4, $5, $6, now() + interval '3 days', $7)
       ON CONFLICT (author_id, client_key) WHERE client_key IS NOT NULL DO NOTHING
       RETURNING id`,
      [body.title, body.description, body.priority, customerId, body.categoryId, user.id, body.clientKey ?? null]
    )
    if (!row) return null
    await addHistory(tx, row.id, user.id, 'Заявка создана')
    return row
  })

  if (!created) {
    const [existing] = await db.query<{ id: number }>('SELECT id FROM requests WHERE author_id = $1 AND client_key = $2', [
      user.id,
      body.clientKey
    ])
    return { id: existing!.id, duplicate: true }
  }

  setResponseStatus(event, 201)
  return { id: created.id }
})
