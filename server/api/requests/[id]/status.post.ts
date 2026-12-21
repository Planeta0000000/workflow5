import { statusLabels } from '#shared/utils/labels'
import { findTransition, reasonErrors, transitionExists } from '#shared/utils/status-rules'
import { statusChangeSchema } from '#shared/utils/schemas'
import type { RequestDto } from '#shared/types/api'

const columns = { waitReason: 'wait_reason', resolution: 'resolution', closeReason: 'close_reason' } as const

export default defineEventHandler(async (event): Promise<RequestDto> => {
  const user = requireUser(event)
  const id = idParam(event)
  const body = await parseBody(event, statusChangeSchema)
  const db = await useDb()

  const request = await findRequest(db, user, id)
  if (!request) throw createError({ statusCode: 404, statusMessage: 'Not Found', message: 'Заявка не найдена.' })

  // пользователь действовал по устаревшему экрану: заявку уже изменили, поэтому конфликт
  if (body.expectedStatus && body.expectedStatus !== request.status) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Conflict',
      message: `Статус заявки уже изменён: сейчас «${statusLabels[request.status]}». Обновите заявку.`
    })
  }

  const transition = findTransition(user.role, request.status, body.status)
  if (!transition) {
    // если для какой-то роли такой переход есть, значит не хватает прав, иначе заявка уже в другом состоянии
    if (transitionExists(request.status, body.status)) {
      throw createError({ statusCode: 403, statusMessage: 'Forbidden', message: 'Ваша роль не может выполнить этот переход.' })
    }
    throw createError({
      statusCode: 409,
      statusMessage: 'Conflict',
      message: `Переход «${statusLabels[request.status]}» → «${statusLabels[body.status]}» недопустим. Обновите заявку.`
    })
  }

  const reason = body.reason?.trim()
  if (transition.reason && !reason) {
    throw createError({ statusCode: 422, statusMessage: 'Unprocessable Entity', message: reasonErrors[transition.reason] })
  }

  devMutationFailure(event)
  if (import.meta.dev) await delay(400)

  const text =
    transition.reason === 'resolution'
      ? `Заявка решена: ${reason}`
      : transition.reason === 'closeReason'
        ? `Заявка закрыта вручную: ${reason}`
        : transition.reason === 'waitReason'
          ? `Статус изменён на «${statusLabels.waiting}». Причина: ${reason}`
          : body.status === 'closed'
            ? 'Клиент подтвердил решение, заявка закрыта'
            : `Статус изменён на «${statusLabels[body.status]}»`

  await db.transaction(async (tx) => {
    // условие по текущему статусу защищает от гонки двух одновременных изменений
    const changed = await tx.query(
      'UPDATE requests SET status = $1, updated_at = now() WHERE id = $2 AND status = $3 RETURNING id',
      [body.status, id, request.status]
    )
    if (!changed.length) {
      throw createError({ statusCode: 409, statusMessage: 'Conflict', message: 'Заявка была изменена другим сотрудником. Обновите её.' })
    }
    if (transition.reason && reason) {
      await tx.query(`UPDATE requests SET ${columns[transition.reason]} = $1 WHERE id = $2`, [reason, id])
    }
    await addHistory(tx, id, user.id, text)
  })

  return (await findRequest(db, user, id))!
})
