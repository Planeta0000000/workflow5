import { canViewRequest } from '#shared/utils/permissions'
import { commentSchema } from '#shared/utils/schemas'

export default defineEventHandler(async (event) => {
  const user = requireUser(event)
  const body = await parseBody(event, commentSchema)
  devCommentFailure(event)
  await delay(import.meta.dev ? 600 : 0)
  const db = await useDb()

  const request = await findRequest(db, user, body.requestId)
  if (!request || !canViewRequest(user, request)) {
    throw createError({ statusCode: 404, statusMessage: 'Not Found', message: 'Заявка не найдена.' })
  }

  // ключ клиента делает отправку идемпотентной: двойной клик или повтор после обрыва не создают второй комментарий
  const created = await db.transaction(async (tx) => {
    const [row] = await tx.query<{ id: number }>(
      `INSERT INTO comments (request_id, author_id, text, client_key) VALUES ($1, $2, $3, $4)
       ON CONFLICT (author_id, client_key) WHERE client_key IS NOT NULL DO NOTHING
       RETURNING id`,
      [request.id, user.id, body.text, body.clientKey ?? null]
    )
    if (!row) return null
    await addHistory(tx, request.id, user.id, 'Добавлен комментарий')
    await tx.query('UPDATE requests SET updated_at = now() WHERE id = $1', [request.id])
    return row
  })

  if (!created) {
    const [existing] = await db.query<{ id: number }>('SELECT id FROM comments WHERE author_id = $1 AND client_key = $2', [
      user.id,
      body.clientKey
    ])
    return { id: existing!.id, duplicate: true }
  }

  setResponseStatus(event, 201)
  return { id: created.id }
})
