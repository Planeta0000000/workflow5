import { describe, expect, it } from 'vitest'
import { decideAccess } from '~/utils/auth-guard'

const base = { path: '/requests', fullPath: '/requests?q=1', expired: false }

describe('доступ к страницам (баг: приватный route после logout)', () => {
  it('гость на приватной странице отправляется на вход с возвратом', () => {
    expect(decideAccess({ ...base, user: null })).toEqual({ type: 'login', redirect: '/requests?q=1' })
  })

  it('если сессия истекла, на странице входа есть причина', () => {
    expect(decideAccess({ ...base, user: null, expired: true })).toMatchObject({ type: 'login', reason: 'expired' })
  })

  it('открытые страницы доступны гостю', () => {
    expect(decideAccess({ ...base, path: '/help', user: null })).toEqual({ type: 'allow' })
  })

  it('вошедший не видит страницу входа', () => {
    expect(decideAccess({ ...base, path: '/login', user: { role: 'client' } })).toEqual({ type: 'dashboard' })
  })

  it('роль без доступа получает 403', () => {
    expect(decideAccess({ ...base, path: '/users', user: { role: 'client' }, roles: ['admin'] })).toEqual({ type: 'forbidden' })
    expect(decideAccess({ ...base, path: '/users', user: { role: 'admin' }, roles: ['admin'] })).toEqual({ type: 'allow' })
  })
})
