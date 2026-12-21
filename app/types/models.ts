import type { SummaryDto } from '#shared/types/api'
import type { RequestPriority, RequestStatus, SortMode } from '#shared/utils/constants'

export type { RequestPriority, RequestStatus, SortMode }
export type AssignFilter = 'all' | 'unassigned' | 'assigned'

export interface RequestComment {
  id: number
  authorId: number
  author: string
  text: string
  createdAt: string
}

export interface TimelineEvent {
  id: number
  text: string
  createdAt: string
}

export interface WorkRequest {
  id: number
  title: string
  description: string
  customerId: number | null
  customer: string
  category: string
  status: RequestStatus
  priority: RequestPriority
  authorId: number
  author: string
  assigneeId: number | null
  assignee: string | null
  resolution: string | null
  waitReason: string | null
  closeReason: string | null
  deadline: string | null
  createdAt: string
  updatedAt: string
  comments: RequestComment[]
  timeline: TimelineEvent[]
  incomplete: boolean
}

export interface RequestsPage {
  items: WorkRequest[]
  total: number
  page: number
  pageSize: number
  totalPages: number
  from: number
  to: number
  summary: SummaryDto
  hasIncomplete: boolean
}

export interface RequestFilters {
  q: string
  status: RequestStatus | 'all'
  priority: RequestPriority | 'all'
  assign: AssignFilter
  sort: SortMode
  page: number
}

export interface UiError {
  status: number | null
  title: string
  text: string
}

// значения, которые показываются сразу, пока запрос на сервер ещё выполняется
export interface RequestOverrides {
  priority?: RequestPriority
}
