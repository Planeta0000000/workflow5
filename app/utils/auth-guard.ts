import type { Role } from '#shared/utils/constants'

export const guestPages = ['/login', '/register']
export const openPages = ['/', '/help', ...guestPages]

export type GuardDecision =
  | { type: 'allow' }
  | { type: 'login'; reason?: 'expired'; redirect: string }
  | { type: 'dashboard' }
  | { type: 'forbidden' }

// единое решение: пускать ли пользователя на страницу. Чистая функция, поэтому проверяется unit-тестом
export function decideAccess(input: {
  path: string
  fullPath: string
  user: { role: Role } | null
  expired: boolean
  roles?: Role[]
}): GuardDecision {
  const { path, fullPath, user, expired, roles } = input

  if (!user) {
    if (openPages.includes(path)) return { type: 'allow' }
    return { type: 'login', ...(expired ? { reason: 'expired' as const } : {}), redirect: fullPath }
  }
  if (guestPages.includes(path)) return { type: 'dashboard' }
  if (roles && !roles.includes(user.role)) return { type: 'forbidden' }
  return { type: 'allow' }
}
