import type { H3Event } from 'h3'

export const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// только для режима разработки: simulate=500 или 429 роняют первую загрузку, retry=1 пропускает повторную
export function devSimulation(event: H3Event) {
  if (!import.meta.dev) return ''
  const query = getQuery(event)
  const simulate = typeof query.simulate === 'string' ? query.simulate : ''
  const retried = String(query.retry ?? '') === '1'

  if ((simulate === '500' || simulate === '429') && !retried) {
    throw createError({
      statusCode: Number(simulate),
      statusMessage: simulate === '429' ? 'Too Many Requests' : 'Internal Server Error'
    })
  }
  return simulate
}

// только для режима разработки: mutation=409 или 500 ломают изменение, чтобы проверить откат
export function devMutationFailure(event: H3Event) {
  if (!import.meta.dev) return
  const mutation = getQuery(event).mutation
  if (mutation === '409') throw createError({ statusCode: 409, statusMessage: 'Conflict', message: 'Заявка была изменена другим сотрудником.' })
  if (mutation === '500') throw createError({ statusCode: 500, statusMessage: 'Internal Server Error' })
}

// только для режима разработки и тестов: mutation=comment или mutation=create роняют первую отправку
export function devCommentFailure(event: H3Event, name: 'comment' | 'create' = 'comment') {
  if (!import.meta.dev) return
  const { mutation, retry } = getQuery(event)
  if (mutation === name && String(retry ?? '') !== '1') {
    throw createError({ statusCode: 500, statusMessage: 'Internal Server Error' })
  }
}
