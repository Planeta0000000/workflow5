import { loginSchema } from '#shared/utils/schemas'
import type { Role } from '#shared/utils/constants'
import type { SessionUser } from '#shared/types/api'

interface LoginRow extends SessionUser {
  passwordHash: string
  active: boolean
  role: Role
}

// не больше 10 попыток входа за 10 минут с одного адреса на одну почту
const attempts = new Map<string, { count: number; resetAt: number }>()
let dummyHash: Promise<string> | undefined

export default defineEventHandler(async (event) => {
  const { email, password } = await parseBody(event, loginSchema)

  const key = `${getRequestIP(event, { xForwardedFor: false }) ?? 'unknown'}:${email}`
  const now = Date.now()
  const entry = attempts.get(key)
  if (entry && entry.resetAt > now && entry.count >= 10) {
    setResponseHeader(event, 'Retry-After', Math.ceil((entry.resetAt - now) / 1000))
    throw createError({
      statusCode: 429,
      statusMessage: 'Too Many Requests',
      message: 'Слишком много попыток входа. Подождите несколько минут.'
    })
  }

  const db = await useDb()
  const [user] = await db.query<LoginRow>(
    `SELECT u.id, u.name, u.email, u.role, u.active, u.password_hash AS "passwordHash",
            u.customer_id AS "customerId", c.name AS "customerName"
     FROM users u LEFT JOIN customers c ON c.id = u.customer_id
     WHERE u.email = $1`,
    [email]
  )

  // для несуществующей почты хеш всё равно проверяется, чтобы время ответа не выдавало, есть ли такой пользователь
  dummyHash ??= hashPassword('не-существующий-пароль')
  const valid = await verifyPassword(password, user?.passwordHash ?? (await dummyHash))
  if (!user || !valid) {
    attempts.set(key, {
      count: entry && entry.resetAt > now ? entry.count + 1 : 1,
      resetAt: entry && entry.resetAt > now ? entry.resetAt : now + 600000
    })
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized', message: 'Неверная почта или пароль.' })
  }
  if (!user.active) {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden', message: 'Учётная запись деактивирована.' })
  }

  attempts.delete(key)
  await createSession(event, user.id)

  const { passwordHash: _hash, active: _active, ...session } = user
  return session satisfies SessionUser
})
