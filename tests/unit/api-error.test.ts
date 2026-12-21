import { describe, expect, it } from 'vitest'
import { describeActionError, describeApiError, describeCreateError, describeMutationError, errorStatus } from '~/utils/api-error'

const http = (statusCode: number, message?: string) => ({ statusCode, data: message ? { message } : undefined })

describe('обработка ошибок API', () => {
  it('достаёт код ошибки', () => {
    expect(errorStatus({ statusCode: 409 })).toBe(409)
    expect(errorStatus(new Error('сеть'))).toBeNull()
  })

  it('500 при загрузке списка предлагает повторить', () => {
    expect(describeApiError(http(500), 'list')?.text).toContain('временно недоступен')
    expect(describeApiError(null, 'list')).toBeNull()
  })

  it('409 при смене приоритета предлагает обновить заявку, 500 — повторить', () => {
    expect(describeMutationError(http(409)).action).toBe('refresh')
    expect(describeMutationError(http(500)).action).toBe('retry')
  })

  it('401, 409 и 500 в окнах действий', () => {
    expect(describeActionError(http(401))).toContain('Сессия истекла')
    expect(describeActionError(http(409, 'Статус уже изменён.'))).toBe('Статус уже изменён.')
    expect(describeActionError(http(500))).toContain('временно недоступен')
  })

  it('создание заявки: текст ошибки как в макете 5.02', () => {
    expect(describeCreateError(http(500))).toBe('Не удалось сохранить изменения. Данные не потеряны. Повторите попытку.')
    expect(describeCreateError(http(422, 'Такой категории нет.'))).toBe('Такой категории нет.')
    expect(describeCreateError(http(401))).toContain('сохранятся')
  })
})
