import type { LocationQuery, LocationQueryValue } from 'vue-router'
import type { RequestFilters, RequestPriority, RequestStatus } from '~/types/models'

export const PAGE_SIZE = 12

export function firstValue(value: LocationQueryValue | LocationQueryValue[] | undefined) {
  return Array.isArray(value) ? (value[0] ?? undefined) : (value ?? undefined)
}

// всё, что пришло из адресной строки, проверяется и при неверном значении заменяется на умолчание
export function parseFilters(query: LocationQuery): RequestFilters {
  const status = firstValue(query.status)
  const priority = firstValue(query.priority)
  const assign = firstValue(query.assign)
  const sort = firstValue(query.sort)
  const page = Number.parseInt(firstValue(query.page) ?? '', 10)

  return {
    q: (firstValue(query.q) ?? '').slice(0, 100),
    status: status && Object.hasOwn(statusLabels, status) ? (status as RequestStatus) : 'all',
    priority: priority && Object.hasOwn(priorityLabels, priority) ? (priority as RequestPriority) : 'all',
    assign: assign === 'assigned' || assign === 'unassigned' ? assign : 'all',
    sort: sort === 'old' || sort === 'priority' ? sort : 'new',
    page: Number.isFinite(page) && page > 0 ? page : 1
  }
}

// в адрес попадают только значения, которые отличаются от умолчаний
export function filtersToQuery(filters: RequestFilters) {
  const query: Record<string, string> = {}
  if (filters.q.trim()) query.q = filters.q.trim()
  if (filters.status !== 'all') query.status = filters.status
  if (filters.priority !== 'all') query.priority = filters.priority
  if (filters.assign !== 'all') query.assign = filters.assign
  if (filters.sort !== 'new') query.sort = filters.sort
  if (filters.page > 1) query.page = String(filters.page)
  return query
}

export function filtersToApiQuery(filters: RequestFilters) {
  return {
    q: filters.q.trim() || undefined,
    status: filters.status === 'all' ? undefined : filters.status,
    priority: filters.priority === 'all' ? undefined : filters.priority,
    assign: filters.assign === 'all' ? undefined : filters.assign,
    sort: filters.sort,
    page: filters.page,
    pageSize: PAGE_SIZE
  }
}
