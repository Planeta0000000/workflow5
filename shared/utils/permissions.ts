import type { RequestStatus, Role } from './constants'

export interface Actor {
  id: number
  role: Role
}

export interface RequestOwnership {
  authorId: number
  assigneeId: number | null
  status: RequestStatus
}

// одно и то же правило проверяет сервер и решает, что показывать в интерфейсе
export function canViewRequest(actor: Actor, request: RequestOwnership) {
  if (actor.role === 'operator' || actor.role === 'admin') return true
  if (actor.role === 'client') return request.authorId === actor.id
  return request.assigneeId === actor.id
}

export const canCreateRequest = (role: Role) => role !== 'agent'
export const canAssign = (role: Role) => role === 'operator' || role === 'admin'
export const canChangePriority = (role: Role) => role === 'operator' || role === 'admin'
export const canListUsers = (role: Role) => role === 'operator' || role === 'admin'
export const canListCustomers = (role: Role) => role === 'operator' || role === 'admin'
export const canManageUsers = (role: Role) => role === 'admin'
export const isStaff = (role: Role) => role === 'operator' || role === 'admin'
