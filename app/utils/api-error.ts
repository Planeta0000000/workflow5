import type { UiError } from '~/types/models'

function statusOf(error: unknown): number | null {
  if (typeof error !== 'object' || error === null) return null
  const e = error as { statusCode?: unknown; status?: unknown }
  const code = Number(e.statusCode ?? e.status)
  return Number.isFinite(code) && code > 0 ? code : null
}

// текст ошибки, который прислал сервер (у ответов 4xx он понятен пользователю)
export function serverMessage(error: unknown): string | null {
  if (typeof error !== 'object' || error === null) return null
  const e = error as { data?: { message?: unknown } }
  return typeof e.data?.message === 'string' ? e.data.message : null
}

export function errorStatus(error: unknown) {
  return statusOf(error)
}

export function describeApiError(error: unknown, subject: 'list' | 'detail'): UiError | null {
  if (!error) return null
  const status = statusOf(error)
  const title = subject === 'list' ? 'Не удалось загрузить заявки' : 'Не удалось загрузить заявку'

  if (status === 429) {
    return { status, title, text: 'Слишком много запросов. Подождите несколько секунд и повторите загрузку.' }
  }
  if (status === 403) {
    return { status, title, text: 'У вас нет прав на просмотр этих данных.' }
  }
  if (status !== null && status >= 500) {
    return {
      status,
      title,
      text: subject === 'list' ? 'Сервис временно недоступен. Попробуйте ещё раз.' : 'Проверьте соединение и повторите загрузку.'
    }
  }
  return { status, title, text: 'Проверьте соединение и повторите загрузку.' }
}

export function isNotFound(error: unknown) {
  return statusOf(error) === 404
}

// текст ошибки действия внутри окна (назначение, смена статуса): понятный пользователю для любого кода ответа
export function describeActionError(error: unknown): string {
  const status = statusOf(error)
  const fromServer = serverMessage(error)

  if (status === 401) return 'Сессия истекла. Войдите снова.'
  if (status === 409) return fromServer ?? 'Заявка уже изменена другим сотрудником. Данные обновлены, проверьте их и повторите действие.'
  if (status === 403 || status === 404 || status === 422) return fromServer ?? 'Действие недоступно.'
  if (status === 429) return 'Слишком много запросов. Подождите несколько секунд и повторите.'
  return 'Сервис временно недоступен. Данные не потеряны, повторите попытку.'
}

// ошибка создания заявки в окне: введённые данные остаются, пользователь может повторить
export function describeCreateError(error: unknown): string {
  const status = statusOf(error)
  if (status === 422) return serverMessage(error) ?? 'Проверьте введённые данные.'
  if (status === 401) return 'Сессия истекла. Войдите снова — введённые данные сохранятся.'
  if (status === 403) return serverMessage(error) ?? 'У вас нет прав на это действие.'
  if (status === 409) return serverMessage(error) ?? 'Заявка уже изменена. Обновите страницу и повторите.'
  if (status === 429) return 'Слишком много запросов. Данные не потеряны. Подождите несколько секунд и повторите попытку.'
  return 'Не удалось сохранить изменения. Данные не потеряны. Повторите попытку.'
}

export interface MutationError {
  title: string
  text: string
  action: 'refresh' | 'retry'
  actionLabel: string
}

// причина отката: конфликт состояния, нехватка прав или временная ошибка сервера
export function describeMutationError(error: unknown): MutationError {
  const status = statusOf(error)
  const title = 'Изменение не сохранено'
  const refresh = { action: 'refresh', actionLabel: 'Обновить заявку' } as const
  const retry = { action: 'retry', actionLabel: 'Повторить изменение' } as const

  if (status === 409) {
    return {
      title,
      text: 'Заявка была изменена другим сотрудником. Предыдущее значение восстановлено. Обновите данные и попробуйте снова.',
      ...refresh
    }
  }
  if (status === 403 || status === 422) {
    return { title, text: `${serverMessage(error) ?? 'Действие недоступно.'} Предыдущее значение восстановлено.`, ...refresh }
  }
  if (status === 429) {
    return {
      title,
      text: 'Слишком много запросов. Предыдущее значение восстановлено. Подождите несколько секунд и повторите изменение.',
      ...retry
    }
  }
  return {
    title,
    text: 'Сервис временно недоступен. Предыдущее значение восстановлено. Попробуйте ещё раз.',
    ...retry
  }
}
