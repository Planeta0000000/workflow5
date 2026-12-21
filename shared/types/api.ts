import type { RequestPriority, RequestStatus, Role } from '../utils/constants'

export interface SessionUser {
  id: number
  name: string
  email: string
  role: Role
  customerId: number | null
  customerName: string | null
}

export interface UserDto extends SessionUser {
  active: boolean
}

export interface CustomerDto {
  id: number
  name: string
}

export interface CategoryDto {
  id: number
  name: string
}

export interface CommentDto {
  id: number
  authorId: number
  authorName: string
  text: string
  createdAt: string
}

export interface HistoryDto {
  id: number
  text: string
  createdAt: string
}

export interface RequestDto {
  id: number
  title: string
  description: string
  status: RequestStatus
  priority: RequestPriority
  customerId: number
  customerName: string
  categoryId: number | null
  categoryName: string | null
  authorId: number
  authorName: string
  assigneeId: number | null
  assigneeName: string | null
  resolution: string | null
  waitReason: string | null
  closeReason: string | null
  deadline: string | null
  createdAt: string
  updatedAt: string
}

export interface RequestDetailDto extends RequestDto {
  comments: CommentDto[]
  history: HistoryDto[]
}

export interface SummaryDto {
  new: number
  inProgress: number
  waiting: number
  resolved: number
}

export interface RequestsResponse {
  items: RequestDto[]
  total: number
  page: number
  pageSize: number
  summary: SummaryDto
}

export interface ListResponse<T> {
  items: T[]
}
