import { canListCustomers } from '#shared/utils/permissions'
import type { CustomerDto, ListResponse } from '#shared/types/api'

export default defineEventHandler(async (event): Promise<ListResponse<CustomerDto>> => {
  requireRole(event, canListCustomers)
  const db = await useDb()
  return { items: await db.query<CustomerDto>('SELECT id, name FROM customers ORDER BY name') }
})
