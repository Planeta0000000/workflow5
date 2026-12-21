import type { RequestStatus } from '#shared/utils/constants'
import { statusLabels } from '#shared/utils/labels'
import { useRequestUiStore } from '~/stores/requestUi'
import type { RequestPriority } from '~/types/models'
import { describeActionError, describeMutationError, errorStatus } from '~/utils/api-error'
import { firstValue } from '~/utils/query'

export type MutationResult = { ok: true } | { ok: false; message: string }

// изменения заявки: приоритет показывается сразу и при ошибке возвращается, остальное ждёт ответа сервера
export function useRequestMutations() {
  const ui = useRequestUiStore()
  const route = useRoute()
  const mutation = computed(() => firstValue(route.query.mutation))

  const keysFor = (id: number) => ['requests-list', 'requests-latest', `request-${id}`]
  const query = () => ({ mutation: mutation.value })

  async function changePriority(id: number, from: RequestPriority, to: RequestPriority) {
    if (from === to) return true

    ui.setPriority(id, to)
    try {
      await $fetch(`/api/requests/${id}`, { method: 'PATCH', body: { priority: to }, query: query() })
      ui.registerChange({ id, from, to })
      await refreshNuxtData(keysFor(id))
      return true
    } catch (error) {
      ui.registerFailure(describeMutationError(error), id, { id, from, to })
      return false
    } finally {
      ui.clearPriority(id)
    }
  }

  // действия, которые показывают ошибку внутри окна, поэтому возвращают результат, а не баннер
  // одно и то же действие по одной заявке не выполняется параллельно: второй вызов получает отказ без запроса
  const inFlight = new Set<string>()

  async function submit(id: number, name: string, request: () => Promise<unknown>, successText: string): Promise<MutationResult> {
    const lock = `${name}:${id}`
    if (inFlight.has(lock)) return { ok: false, message: 'Действие уже выполняется. Подождите.' }
    inFlight.add(lock)
    try {
      await request()
      await refreshNuxtData(keysFor(id))
      ui.showSuccess(successText)
      return { ok: true }
    } catch (error) {
      // 409 значит, что заявку уже изменили: подтягиваем актуальное состояние, чтобы окно и страница не расходились
      if (errorStatus(error) === 409) await refreshNuxtData(keysFor(id)).catch(() => {})
      return { ok: false, message: describeActionError(error) }
    } finally {
      inFlight.delete(lock)
    }
  }

  // expected* — то, что пользователь видел на экране: если на сервере уже другое значение, он ответит 409
  function assign(id: number, assigneeId: number | null, comment?: string, expectedAssigneeId?: number | null) {
    return submit(
      id,
      'assign',
      () =>
        $fetch(`/api/requests/${id}`, {
          method: 'PATCH',
          body: { assigneeId, comment: comment || undefined, expectedAssigneeId },
          query: query()
        }),
      assigneeId ? 'Исполнитель назначен' : 'Исполнитель снят'
    )
  }

  function changeStatus(id: number, status: RequestStatus, reason?: string, expectedStatus?: RequestStatus) {
    return submit(
      id,
      'status',
      () =>
        $fetch(`/api/requests/${id}/status`, {
          method: 'POST',
          body: { status, reason: reason || undefined, expectedStatus },
          query: query()
        }),
      `Статус изменён на «${statusLabels[status]}»`
    )
  }

  // ошибку быстрого действия показывает баннер
  function reportFailure(id: number, result: MutationResult) {
    if (result.ok) return
    ui.registerFailure(
      {
        title: 'Изменение не сохранено',
        text: `${result.message} Предыдущее значение восстановлено.`,
        action: 'refresh',
        actionLabel: 'Обновить заявку'
      },
      id
    )
  }

  // отмена последнего изменения, повторное нажатие возвращает его обратно
  async function undo() {
    const change = ui.lastChange
    if (!change) return
    await changePriority(change.id, change.to, change.from)
  }

  async function retryFailed() {
    const change = ui.failedChange
    if (!change) return
    await changePriority(change.id, change.from, change.to)
  }

  async function refresh() {
    const id = ui.refreshId
    ui.dismiss()
    await refreshNuxtData(id ? keysFor(id) : ['requests-list', 'requests-latest'])
  }

  return { changePriority, assign, changeStatus, reportFailure, undo, retryFailed, refresh }
}
