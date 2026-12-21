import type { CategoryDto, ListResponse } from '#shared/types/api'

export default defineEventHandler(async (event): Promise<ListResponse<CategoryDto>> => {
  requireUser(event)
  const db = await useDb()
  return { items: await db.query<CategoryDto>('SELECT id, name FROM categories ORDER BY id') }
})
