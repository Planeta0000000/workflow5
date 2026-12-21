import type { RequestPriority, RequestStatus, Role } from './constants'

export const statusLabels: Record<RequestStatus, string> = {
  new: 'Новая',
  assigned: 'Назначена',
  in_progress: 'В работе',
  waiting: 'Ожидание',
  resolved: 'Решена',
  closed: 'Закрыта'
}

export const priorityLabels: Record<RequestPriority, string> = {
  low: 'Низкий',
  normal: 'Обычный',
  high: 'Высокий',
  critical: 'Критичный'
}

export const roleLabels: Record<Role, string> = {
  client: 'Клиент',
  operator: 'Оператор',
  agent: 'Исполнитель',
  admin: 'Администратор'
}
