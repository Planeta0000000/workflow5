import { defineStore } from 'pinia'
import type { RequestOverrides, RequestPriority } from '~/types/models'
import type { MutationError } from '~/utils/api-error'
import { priorityLabels } from '#shared/utils/labels'

export interface RequestChange {
  id: number
  from: RequestPriority
  to: RequestPriority
}

export type NoticeAction = 'undo' | 'refresh' | 'retry'

export interface UiNotice {
  kind: 'success' | 'error'
  title?: string
  text: string
  action?: NoticeAction
  actionLabel?: string
}

// то, что связывает страницы списка и заявки: баннер, последнее изменение для отмены и значения до ответа сервера
export const useRequestUiStore = defineStore('requestUi', () => {
  const notice = ref<UiNotice | null>(null)
  const lastChange = ref<RequestChange | null>(null)
  const failedChange = ref<RequestChange | null>(null)
  const refreshId = ref<number | null>(null)
  const overrides = ref<Record<number, RequestOverrides>>({})
  let timer: ReturnType<typeof setTimeout> | undefined

  function dismiss() {
    clearTimeout(timer)
    notice.value = null
  }

  function show(next: UiNotice, ttl?: number) {
    dismiss()
    notice.value = next
    if (ttl && import.meta.client) timer = setTimeout(dismiss, ttl)
  }

  function showSuccess(text: string) {
    show({ kind: 'success', text }, 8000)
  }

  // успешная смена приоритета, её можно отменить
  function registerChange(change: RequestChange) {
    lastChange.value = change
    failedChange.value = null
    show(
      {
        kind: 'success',
        text: `Приоритет изменён на «${priorityLabels[change.to]}»`,
        action: 'undo',
        actionLabel: 'Отменить изменение'
      },
      12000
    )
  }

  function registerFailure(error: MutationError, requestId: number, change?: RequestChange) {
    failedChange.value = change ?? null
    refreshId.value = requestId
    show({
      kind: 'error',
      title: error.title,
      text: error.text,
      action: error.action,
      actionLabel: error.actionLabel
    })
  }

  function setPriority(id: number, value: RequestPriority) {
    overrides.value = { ...overrides.value, [id]: { ...overrides.value[id], priority: value } }
  }

  function clearPriority(id: number) {
    const next = { ...overrides.value }
    delete next[id]
    overrides.value = next
  }

  // при смене пользователя ничего из прошлого сеанса не остаётся
  function reset() {
    dismiss()
    lastChange.value = null
    failedChange.value = null
    refreshId.value = null
    overrides.value = {}
  }

  return {
    reset,
    notice,
    lastChange,
    failedChange,
    refreshId,
    overrides,
    dismiss,
    showSuccess,
    registerChange,
    registerFailure,
    setPriority,
    clearPriority
  }
})
