import { ref } from 'vue'
import { createSubmissionKeeper, newClientKey } from '~/utils/client-key'

export type SubmitOutcome<R> = { status: 'ok'; value: R } | { status: 'error'; error: unknown } | { status: 'skipped' }

// отправка формы без дублей:
// 1) пока предыдущая отправка не закончилась, новая не стартует (двойной клик, Enter + клик);
// 2) у повторной отправки того же содержимого тот же ключ, и сервер не создаёт второй раз то, что уже сохранил.
export function useSubmitOnce(makeKey: () => string = newClientKey) {
  const pending = ref(false)
  const keeper = createSubmissionKeeper(makeKey)

  async function submit<R>(payload: unknown, send: (clientKey: string) => Promise<R>): Promise<SubmitOutcome<R>> {
    // флаг ставится синхронно, до первого await, поэтому второй вызов в том же тике уже видит его
    if (pending.value) return { status: 'skipped' }
    pending.value = true
    try {
      const value = await send(keeper.keyFor(payload))
      keeper.reset()
      return { status: 'ok', value }
    } catch (error) {
      return { status: 'error', error }
    } finally {
      pending.value = false
    }
  }

  return { pending, submit, resetKey: keeper.reset }
}
