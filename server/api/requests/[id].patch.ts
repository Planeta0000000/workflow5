import { canAssign, canChangePriority } from '#shared/utils/permissions'
import { priorityLabels, statusLabels } from '#shared/utils/labels'
import { updateRequestSchema } from '#shared/utils/schemas'
import type { RequestDto } from '#shared/types/api'

export default defineEventHandler(async (event): Promise<RequestDto> => {
  const user = requireUser(event)
  const id = idParam(event)
  const body = await parseBody(event, updateRequestSchema)
  const db = await useDb()

  const request = await findRequest(db, user, id)
  if (!request) throw createError({ statusCode: 404, statusMessage: 'Not Found', message: 'Заявка не найдена.' })

  if (body.assigneeId !== undefined && !canAssign(user.role)) {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden', message: 'Назначать исполнителя могут только оператор и администратор.' })
  }
  if (body.priority !== undefined && !canChangePriority(user.role)) {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden', message: 'Менять приоритет могут только оператор и администратор.' })
  }

  if (body.expectedAssigneeId !== undefined && body.expectedAssigneeId !== request.assigneeId) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Conflict',
      message: 'Исполнитель заявки уже изменён другим сотрудником. Обновите заявку.'
    })
  }

  devMutationFailure(event)
  if (import.meta.dev) await delay(400)

  let assignee: { id: number; name: string } | null = null
  if (body.assigneeId) {
    const [candidate] = await db.query<{ id: number; name: string; role: string; active: boolean }>(
      'SELECT id, name, role, active FROM users WHERE id = $1',
      [body.assigneeId]
    )
    if (!candidate || candidate.role !== 'agent') {
      throw createError({ statusCode: 422, statusMessage: 'Unprocessable Entity', message: 'Исполнителем может быть только сотрудник с ролью «Исполнитель».' })
    }
    if (!candidate.active) {
      throw createError({
        statusCode: 422,
        statusMessage: 'Unprocessable Entity',
        message: 'Деактивированный сотрудник не может получить новое назначение. Выберите активного исполнителя.'
      })
    }
    assignee = candidate
  }

  await db.transaction(async (tx) => {
    if (body.assigneeId !== undefined && body.assigneeId !== request.assigneeId) {
      if (assignee) {
        await tx.query('UPDATE requests SET assignee_id = $1, updated_at = now() WHERE id = $2', [assignee.id, id])
        await addHistory(tx, id, user.id, `Назначен исполнитель: ${assignee.name}`)
        if (request.status === 'new') {
          await tx.query(`UPDATE requests SET status = 'assigned' WHERE id = $1`, [id])
          await addHistory(tx, id, user.id, `Статус изменён на «${statusLabels.assigned}»`)
        }
      } else {
        await tx.query('UPDATE requests SET assignee_id = NULL, updated_at = now() WHERE id = $1', [id])
        await addHistory(tx, id, user.id, 'Исполнитель снят с заявки')
        if (request.status === 'assigned') {
          await tx.query(`UPDATE requests SET status = 'new' WHERE id = $1`, [id])
          await addHistory(tx, id, user.id, `Статус изменён на «${statusLabels.new}»`)
        }
      }

      if (body.comment) {
        await tx.query('INSERT INTO comments (request_id, author_id, text) VALUES ($1, $2, $3)', [id, user.id, body.comment])
      }
    }

    if (body.priority !== undefined && body.priority !== request.priority) {
      await tx.query('UPDATE requests SET priority = $1, updated_at = now() WHERE id = $2', [body.priority, id])
      await addHistory(tx, id, user.id, `Приоритет изменён на «${priorityLabels[body.priority]}»`)
    }
  })

  return (await findRequest(db, user, id))!
})
