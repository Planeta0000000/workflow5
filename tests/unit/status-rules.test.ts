import { describe, expect, it } from 'vitest'
import { STATUSES, type RequestStatus, type Role } from '#shared/utils/constants'
import { availableTransitions, findTransition, transitionExists } from '#shared/utils/status-rules'

const targets = (role: Role, from: RequestStatus) => availableTransitions(role, from).map((t) => t.to)

describe('переходы статусов', () => {
  it('из «Новая» в «Назначена» обычным переходом попасть нельзя, только через назначение исполнителя', () => {
    for (const role of ['client', 'operator', 'agent', 'admin'] as Role[]) {
      expect(targets(role, 'new')).not.toContain('assigned')
    }
  })

  it('исполнитель берёт назначенную заявку в работу', () => {
    expect(targets('agent', 'assigned')).toEqual(['in_progress'])
  })

  it('переход в «Ожидание» требует причину ожидания', () => {
    expect(findTransition('agent', 'in_progress', 'waiting')).toEqual({ to: 'waiting', reason: 'waitReason' })
  })

  it('переход в «Решена» требует результат решения', () => {
    expect(findTransition('agent', 'in_progress', 'resolved')?.reason).toBe('resolution')
    expect(findTransition('agent', 'waiting', 'resolved')?.reason).toBe('resolution')
  })

  it('клиент подтверждает решение без причины, и только из «Решена»', () => {
    expect(findTransition('client', 'resolved', 'closed')).toEqual({ to: 'closed', reason: undefined })
    expect(targets('client', 'in_progress')).toEqual([])
    expect(targets('client', 'new')).toEqual([])
  })

  it('ручное закрытие доступно оператору и администратору и требует причину', () => {
    for (const role of ['operator', 'admin'] as Role[]) {
      expect(findTransition(role, 'in_progress', 'closed')?.reason).toBe('closeReason')
    }
    expect(findTransition('agent', 'in_progress', 'closed')).toBeUndefined()
  })

  it('закрытая заявка не имеет переходов ни для какой роли', () => {
    for (const role of ['client', 'operator', 'agent', 'admin'] as Role[]) {
      expect(targets(role, 'closed')).toEqual([])
    }
  })

  it('решённую заявку исполнитель может вернуть в работу', () => {
    expect(targets('agent', 'resolved')).toContain('in_progress')
  })

  it('transitionExists отличает «нет прав» от «заявка в другом состоянии»', () => {
    // переход решена → закрыта существует (для клиента), значит исполнителю отказ по правам (403)
    expect(transitionExists('resolved', 'closed')).toBe(true)
    expect(findTransition('agent', 'resolved', 'closed')).toBeUndefined()
    // перехода новая → решена нет ни у кого, значит это конфликт состояния (409)
    expect(transitionExists('new', 'resolved')).toBe(false)
  })

  it('каждый статус, кроме «Закрыта», имеет хотя бы один выход для оператора', () => {
    for (const status of STATUSES.filter((s) => s !== 'closed')) {
      expect(targets('operator', status).length).toBeGreaterThan(0)
    }
  })
})
