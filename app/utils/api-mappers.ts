import type { RequestDetailDto, RequestDto, RequestsResponse } from '#shared/types/api'
import type { RequestOverrides, RequestsPage, WorkRequest } from '~/types/models'

// единственное место, где ответ API превращается в модель интерфейса
export function mapRequest(dto: RequestDto | RequestDetailDto): WorkRequest {
  const detail = 'comments' in dto ? dto : null

  return {
    id: dto.id,
    title: dto.title?.trim() || 'Без названия',
    description: dto.description?.trim() || 'Описание не указано',
    customerId: dto.customerId ?? null,
    customer: dto.customerName || 'Клиент не указан',
    category: dto.categoryName ?? 'Не указана',
    status: dto.status,
    priority: dto.priority,
    authorId: dto.authorId,
    author: dto.authorName,
    assigneeId: dto.assigneeId ?? null,
    assignee: dto.assigneeName ?? null,
    resolution: dto.resolution ?? null,
    waitReason: dto.waitReason ?? null,
    closeReason: dto.closeReason ?? null,
    deadline: dto.deadline ?? null,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
    comments:
      detail?.comments.map((c) => ({
        id: c.id,
        authorId: c.authorId,
        author: c.authorName,
        text: c.text,
        createdAt: c.createdAt
      })) ?? [],
    timeline: detail?.history ?? [],
    incomplete: !dto.title || !dto.customerName
  }
}

export function applyOverrides(request: WorkRequest, overrides?: RequestOverrides): WorkRequest {
  return overrides ? { ...request, ...overrides } : request
}

export function mapRequestsPage(
  response: RequestsResponse,
  overrides: Record<number, RequestOverrides> = {}
): RequestsPage {
  const items = response.items.map((item) => applyOverrides(mapRequest(item), overrides[item.id]))

  return {
    items,
    total: response.total,
    page: response.page,
    pageSize: response.pageSize,
    totalPages: Math.max(1, Math.ceil(response.total / response.pageSize)),
    from: response.total ? (response.page - 1) * response.pageSize + 1 : 0,
    to: Math.min(response.page * response.pageSize, response.total),
    summary: response.summary,
    hasIncomplete: items.some((item) => item.incomplete)
  }
}
