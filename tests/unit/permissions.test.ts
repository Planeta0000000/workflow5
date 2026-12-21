import { describe, expect, it } from 'vitest'
import {
  canAssign,
  canChangePriority,
  canCreateRequest,
  canListUsers,
  canManageUsers,
  canViewRequest,
  isStaff
} from '#shared/utils/permissions'

const request = { authorId: 10, assigneeId: 20, status: 'new' as const }

describe('видимость заявки', () => {
  it('клиент видит только свои заявки', () => {
    expect(canViewRequest({ id: 10, role: 'client' }, request)).toBe(true)
    expect(canViewRequest({ id: 11, role: 'client' }, request)).toBe(false)
  })

  it('исполнитель видит только назначенные ему', () => {
    expect(canViewRequest({ id: 20, role: 'agent' }, request)).toBe(true)
    expect(canViewRequest({ id: 21, role: 'agent' }, request)).toBe(false)
    expect(canViewRequest({ id: 20, role: 'agent' }, { ...request, assigneeId: null })).toBe(false)
  })

  it('оператор и администратор видят все заявки', () => {
    expect(canViewRequest({ id: 1, role: 'operator' }, request)).toBe(true)
    expect(canViewRequest({ id: 2, role: 'admin' }, request)).toBe(true)
  })
})

describe('права по ролям', () => {
  it('исполнитель не создаёт заявки', () => {
    expect(canCreateRequest('agent')).toBe(false)
    expect(canCreateRequest('client')).toBe(true)
    expect(canCreateRequest('operator')).toBe(true)
  })

  it('назначать и менять приоритет могут только оператор и администратор', () => {
    for (const role of ['operator', 'admin'] as const) {
      expect(canAssign(role)).toBe(true)
      expect(canChangePriority(role)).toBe(true)
      expect(isStaff(role)).toBe(true)
      expect(canListUsers(role)).toBe(true)
    }
    for (const role of ['client', 'agent'] as const) {
      expect(canAssign(role)).toBe(false)
      expect(canChangePriority(role)).toBe(false)
      expect(isStaff(role)).toBe(false)
    }
  })

  it('пользователями управляет только администратор', () => {
    expect(canManageUsers('admin')).toBe(true)
    expect(canManageUsers('operator')).toBe(false)
  })
})
