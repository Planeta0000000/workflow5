import { z } from 'zod'
import { PRIORITIES, ROLES, SORT_MODES, STATUSES } from './constants'

const email = z.string().trim().toLowerCase().email('Введите корректный адрес электронной почты.')
// ключ идемпотентности: повторная отправка с тем же ключом не создаёт дубль
const clientKey = z.string().trim().min(8).max(100).optional()
const name = z.string().trim().min(2, 'Введите имя.').max(100, 'Имя слишком длинное.')

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Введите пароль.').max(200)
})

export const registerSchema = z.object({
  name,
  company: z.string().trim().min(2, 'Укажите компанию.').max(120, 'Название компании слишком длинное.'),
  email,
  password: z.string().min(8, 'Пароль не короче 8 символов.').max(200)
})

export const profileSchema = z.object({ name, email })

export const createRequestSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Укажите название заявки.')
    .min(5, 'Название не короче 5 символов.')
    .max(200, 'Название слишком длинное.'),
  description: z
    .string()
    .trim()
    .min(1, 'Опишите проблему.')
    .min(10, 'Опишите проблему хотя бы в 10 символов.')
    .max(5000, 'Описание слишком длинное.'),
  categoryId: z.number({ error: 'Выберите категорию.' }).int().positive('Выберите категорию.'),
  priority: z.enum(PRIORITIES),
  customerId: z.number().int().positive().optional(),
  clientKey
})

export const updateRequestSchema = z
  .object({
    priority: z.enum(PRIORITIES).optional(),
    assigneeId: z.number().int().positive().nullable().optional(),
    // исполнитель, которого пользователь видел на экране: если сейчас другой, сервер ответит 409
    expectedAssigneeId: z.number().int().positive().nullable().optional(),
    comment: z.string().trim().max(2000).optional()
  })
  .refine((v) => v.priority !== undefined || v.assigneeId !== undefined, 'Нечего менять.')

export const statusChangeSchema = z.object({
  status: z.enum(STATUSES),
  reason: z.string().trim().max(5000).optional(),
  // статус, который пользователь видел на экране: если сейчас другой, сервер ответит 409
  expectedStatus: z.enum(STATUSES).optional()
})

export const commentSchema = z.object({
  requestId: z.number().int().positive(),
  text: z.string().trim().min(1, 'Напишите текст комментария.').max(2000, 'Комментарий слишком длинный.'),
  clientKey
})

export const userUpdateSchema = z
  .object({
    active: z.boolean().optional(),
    role: z.enum(ROLES).optional()
  })
  .refine((v) => v.active !== undefined || v.role !== undefined, 'Нечего менять.')

export const listQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  status: z.enum(STATUSES).optional(),
  priority: z.enum(PRIORITIES).optional(),
  assign: z.enum(['assigned', 'unassigned']).optional(),
  sort: z.enum(SORT_MODES).default('new'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12)
})

export type LoginInput = z.infer<typeof loginSchema>
export type RegisterInput = z.infer<typeof registerSchema>
export type ProfileInput = z.infer<typeof profileSchema>
export type CreateRequestInput = z.infer<typeof createRequestSchema>
export type UpdateRequestInput = z.infer<typeof updateRequestSchema>
export type StatusChangeInput = z.infer<typeof statusChangeSchema>
export type CommentInput = z.infer<typeof commentSchema>
export type UserUpdateInput = z.infer<typeof userUpdateSchema>
