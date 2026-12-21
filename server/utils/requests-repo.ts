import type {
  CommentDto,
  HistoryDto,
  RequestDetailDto,
  RequestDto,
  RequestsResponse,
  SessionUser,
  SummaryDto
} from '#shared/types/api'
import type { z } from 'zod'
import type { listQuerySchema } from '#shared/utils/schemas'
import type { Queryable } from './db'

export type ListQuery = z.infer<typeof listQuerySchema>

const iso = (value: unknown) => (value instanceof Date ? value.toISOString() : (value as string | null))

export const requestSelect = `
  SELECT r.id, r.title, r.description, r.status, r.priority,
    r.customer_id AS "customerId", c.name AS "customerName",
    r.category_id AS "categoryId", cat.name AS "categoryName",
    r.author_id AS "authorId", au.name AS "authorName",
    r.assignee_id AS "assigneeId", asg.name AS "assigneeName",
    r.resolution, r.wait_reason AS "waitReason", r.close_reason AS "closeReason",
    r.deadline, r.created_at AS "createdAt", r.updated_at AS "updatedAt"
  FROM requests r
  JOIN customers c ON c.id = r.customer_id
  LEFT JOIN categories cat ON cat.id = r.category_id
  JOIN users au ON au.id = r.author_id
  LEFT JOIN users asg ON asg.id = r.assignee_id`

function toDto(row: RequestDto): RequestDto {
  return {
    ...row,
    deadline: iso(row.deadline),
    createdAt: iso(row.createdAt) as string,
    updatedAt: iso(row.updatedAt) as string
  }
}

// условие видимости: клиент видит свои заявки, исполнитель назначенные ему, оператор и администратор все
export function visibility(user: SessionUser, params: unknown[]) {
  if (user.role === 'client') {
    params.push(user.id)
    return `r.author_id = $${params.length}`
  }
  if (user.role === 'agent') {
    params.push(user.id)
    return `r.assignee_id = $${params.length}`
  }
  return 'true'
}

export async function findRequest(db: Queryable, user: SessionUser, id: number) {
  const params: unknown[] = [id]
  const scope = visibility(user, params)
  const [row] = await db.query<RequestDto>(`${requestSelect} WHERE r.id = $1 AND ${scope}`, params)
  return row ? toDto(row) : null
}

export async function findRequestDetail(db: Queryable, user: SessionUser, id: number): Promise<RequestDetailDto | null> {
  const request = await findRequest(db, user, id)
  if (!request) return null

  const comments = await db.query<CommentDto>(
    `SELECT cm.id, cm.author_id AS "authorId", u.name AS "authorName", cm.text, cm.created_at AS "createdAt"
     FROM comments cm JOIN users u ON u.id = cm.author_id
     WHERE cm.request_id = $1 ORDER BY cm.created_at, cm.id`,
    [id]
  )
  const history = await db.query<HistoryDto>(
    `SELECT id, text, created_at AS "createdAt" FROM request_history WHERE request_id = $1 ORDER BY created_at, id`,
    [id]
  )

  return {
    ...request,
    comments: comments.map((c) => ({ ...c, createdAt: iso(c.createdAt) as string })),
    history: history.map((h) => ({ ...h, createdAt: iso(h.createdAt) as string }))
  }
}

const escapeLike = (value: string) => value.replace(/[\\%_]/g, (m) => `\\${m}`)

export async function listRequests(db: Queryable, user: SessionUser, query: ListQuery): Promise<RequestsResponse> {
  const params: unknown[] = []
  const scope = visibility(user, params)

  const summaryRows = await db.query<{ status: string; count: number }>(
    `SELECT r.status, count(*)::int AS count FROM requests r WHERE ${scope} GROUP BY r.status`,
    params
  )
  const count = (status: string) => summaryRows.find((r) => r.status === status)?.count ?? 0
  const summary: SummaryDto = {
    new: count('new'),
    inProgress: count('in_progress'),
    waiting: count('waiting'),
    resolved: count('resolved')
  }

  const conditions = [scope]
  const filterParams = [...params]
  const add = (value: unknown) => {
    filterParams.push(value)
    return `$${filterParams.length}`
  }

  if (query.q) {
    const like = add(`%${escapeLike(query.q.toLowerCase().replace(/^#/, ''))}%`)
    conditions.push(`(CAST(r.id AS text) LIKE ${like} OR lower(r.title) LIKE ${like} OR lower(c.name) LIKE ${like})`)
  }
  if (query.status) conditions.push(`r.status = ${add(query.status)}`)
  if (query.priority) conditions.push(`r.priority = ${add(query.priority)}`)
  // фильтр по назначению имеет смысл только для тех, кто видит и назначенные, и нет
  if (query.assign && (user.role === 'operator' || user.role === 'admin')) {
    conditions.push(query.assign === 'assigned' ? 'r.assignee_id IS NOT NULL' : 'r.assignee_id IS NULL')
  }

  const where = conditions.join(' AND ')
  const [totalRow] = await db.query<{ total: number }>(
    `SELECT count(*)::int AS total FROM requests r JOIN customers c ON c.id = r.customer_id WHERE ${where}`,
    filterParams
  )

  const total = totalRow?.total ?? 0
  const pages = Math.max(1, Math.ceil(total / query.pageSize))
  const page = Math.min(query.page, pages)

  const order =
    query.sort === 'old'
      ? 'r.created_at ASC, r.id ASC'
      : query.sort === 'priority'
        ? `CASE r.priority WHEN 'critical' THEN 3 WHEN 'high' THEN 2 WHEN 'normal' THEN 1 ELSE 0 END DESC, r.created_at DESC, r.id DESC`
        : 'r.created_at DESC, r.id DESC'

  const limit = add(query.pageSize)
  const offset = add((page - 1) * query.pageSize)
  const rows = await db.query<RequestDto>(
    `${requestSelect} WHERE ${where} ORDER BY ${order} LIMIT ${limit} OFFSET ${offset}`,
    filterParams
  )

  return { items: rows.map(toDto), total, page, pageSize: query.pageSize, summary }
}

export function addHistory(db: Queryable, requestId: number, actorId: number | null, text: string) {
  return db.query('INSERT INTO request_history (request_id, actor_id, text) VALUES ($1, $2, $3)', [
    requestId,
    actorId,
    text
  ])
}
