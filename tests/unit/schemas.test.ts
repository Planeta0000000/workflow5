import { describe, expect, it } from 'vitest'
import { commentSchema, createRequestSchema, statusChangeSchema, updateRequestSchema } from '#shared/utils/schemas'
import { fieldErrors } from '~/utils/forms'

const valid = {
  title: 'Не работает доступ к CRM',
  description: 'После обновления не удаётся войти в CRM.',
  categoryId: 1,
  priority: 'high'
}

function errorsOf(input: unknown) {
  const result = createRequestSchema.safeParse(input)
  if (result.success) throw new Error('ожидалась ошибка')
  return fieldErrors(result.error)
}

describe('создание заявки (макет 5.03)', () => {
  it('принимает корректные данные', () => {
    expect(createRequestSchema.safeParse(valid).success).toBe(true)
  })

  it('пустое название и описание дают тексты из макета', () => {
    const errors = errorsOf({ ...valid, title: '', description: '' })
    expect(errors.title).toBe('Укажите название заявки.')
    expect(errors.description).toBe('Опишите проблему.')
  })

  it('пробелы вместо названия считаются пустым названием', () => {
    expect(errorsOf({ ...valid, title: '     ' }).title).toBe('Укажите название заявки.')
  })

  it('без категории и с неизвестным приоритетом заявку создать нельзя', () => {
    expect(createRequestSchema.safeParse({ ...valid, categoryId: undefined }).success).toBe(false)
    expect(createRequestSchema.safeParse({ ...valid, priority: 'urgent' }).success).toBe(false)
  })
})

describe('комментарий', () => {
  it('пустой и слишком длинный текст отклоняются', () => {
    expect(commentSchema.safeParse({ requestId: 1, text: '   ' }).success).toBe(false)
    expect(commentSchema.safeParse({ requestId: 1, text: 'а'.repeat(2001) }).success).toBe(false)
    expect(commentSchema.safeParse({ requestId: 1, text: 'ок', clientKey: 'abcdefgh-1' }).success).toBe(true)
  })
})

describe('защита от конфликтов (409)', () => {
  it('схемы принимают expectedStatus и expectedAssigneeId', () => {
    expect(statusChangeSchema.safeParse({ status: 'resolved', expectedStatus: 'in_progress' }).success).toBe(true)
    expect(statusChangeSchema.safeParse({ status: 'resolved', expectedStatus: 'bogus' }).success).toBe(false)
    expect(updateRequestSchema.safeParse({ assigneeId: 3, expectedAssigneeId: null }).success).toBe(true)
    expect(updateRequestSchema.safeParse({}).success).toBe(false)
  })
})
