import type { RequestStatus, Role } from './constants'

export type ReasonField = 'waitReason' | 'resolution' | 'closeReason'

interface Rule {
  from: RequestStatus[]
  to: RequestStatus
  roles: Role[]
  reason?: ReasonField
}

const working: Role[] = ['agent', 'operator', 'admin']
const staff: Role[] = ['operator', 'admin']

const RULES: Rule[] = [
  { from: ['assigned'], to: 'in_progress', roles: working },
  { from: ['in_progress'], to: 'waiting', roles: working, reason: 'waitReason' },
  { from: ['waiting'], to: 'in_progress', roles: working },
  { from: ['in_progress', 'waiting'], to: 'resolved', roles: working, reason: 'resolution' },
  { from: ['resolved'], to: 'in_progress', roles: working },
  // клиент подтверждает решение, причина не нужна
  { from: ['resolved'], to: 'closed', roles: ['client'] },
  // ручное закрытие доступно только оператору и администратору и требует причины
  { from: ['new', 'assigned', 'in_progress', 'waiting', 'resolved'], to: 'closed', roles: staff, reason: 'closeReason' }
]

export interface Transition {
  to: RequestStatus
  reason?: ReasonField
}

export const reasonLabels: Record<ReasonField, string> = {
  waitReason: 'Причина ожидания',
  resolution: 'Результат решения',
  closeReason: 'Причина закрытия'
}

export const reasonErrors: Record<ReasonField, string> = {
  waitReason: 'Укажите причину ожидания.',
  resolution: 'Опишите результат решения.',
  closeReason: 'Укажите причину ручного закрытия.'
}

export function availableTransitions(role: Role, from: RequestStatus): Transition[] {
  return RULES.filter((r) => r.roles.includes(role) && r.from.includes(from)).map((r) => ({
    to: r.to,
    reason: r.reason
  }))
}

export function findTransition(role: Role, from: RequestStatus, to: RequestStatus) {
  return availableTransitions(role, from).find((t) => t.to === to)
}

// переход существует для какой-то роли, значит запрет связан с правами, а не с состоянием заявки
export function transitionExists(from: RequestStatus, to: RequestStatus) {
  return RULES.some((r) => r.from.includes(from) && r.to === to)
}
