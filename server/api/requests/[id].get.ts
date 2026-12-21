import type { RequestDetailDto } from '#shared/types/api'

export default defineEventHandler(async (event): Promise<RequestDetailDto> => {
  const user = requireUser(event)
  devSimulation(event)
  const id = idParam(event)
  const db = await useDb()
  if (import.meta.dev) await delay(400)

  // чужая заявка выглядит так же, как несуществующая
  const request = await findRequestDetail(db, user, id)
  if (!request) throw createError({ statusCode: 404, statusMessage: 'Not Found', message: 'Заявка не найдена.' })
  return request
})
