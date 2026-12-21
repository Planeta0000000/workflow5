import { listQuerySchema } from '#shared/utils/schemas'
import type { RequestsResponse } from '#shared/types/api'

export default defineEventHandler(async (event): Promise<RequestsResponse> => {
  const user = requireUser(event)
  const simulate = devSimulation(event)
  const query = validate(listQuerySchema, getQuery(event))

  const db = await useDb()
  if (import.meta.dev) await delay(500)

  if (simulate === 'empty') {
    return { items: [], total: 0, page: 1, pageSize: query.pageSize, summary: { new: 0, inProgress: 0, waiting: 0, resolved: 0 } }
  }
  return listRequests(db, user, query)
})
