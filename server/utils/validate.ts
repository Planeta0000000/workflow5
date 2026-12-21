import type { z } from 'zod'

export function validate<S extends z.ZodType>(schema: S, data: unknown): z.infer<S> {
  const result = schema.safeParse(data)
  if (result.success) return result.data

  throw createError({
    statusCode: 422,
    statusMessage: 'Unprocessable Entity',
    message: result.error.issues[0]?.message ?? 'Некорректные данные.',
    data: { issues: result.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })) }
  })
}

export async function parseBody<S extends z.ZodType>(event: Parameters<typeof readBody>[0], schema: S) {
  return validate(schema, await readBody(event))
}

export function idParam(event: Parameters<typeof getRouterParam>[0], name = 'id') {
  const id = Number(getRouterParam(event, name))
  if (!Number.isInteger(id) || id < 1) {
    throw createError({ statusCode: 404, statusMessage: 'Not Found', message: 'Не найдено.' })
  }
  return id
}
