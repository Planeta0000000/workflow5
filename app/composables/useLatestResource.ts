import { computed, onScopeDispose, ref, shallowRef, watch } from 'vue'
import { createLatestGuard, querySignature } from '~/utils/latest'

interface Options<Q, T> {
  query: () => Q
  fetcher: (query: Q, signal: AbortSignal) => Promise<T>
  immediate?: boolean
}

// загрузка данных по параметрам, которые часто меняются (поиск, фильтры).
// Пока идёт запрос, пользователь мог изменить параметры: ответ старого запроса отбрасывается и не затирает новый.
export function useLatestResource<Q extends Record<string, unknown>, T>({ query, fetcher, immediate = import.meta.client }: Options<Q, T>) {
  const guard = createLatestGuard()
  const data = shallowRef<T | null>(null)
  // для каких параметров получены текущие данные
  const loadedFor = ref<string | null>(null)
  const error = shallowRef<unknown>(null)
  const pending = ref(false)
  let controller: AbortController | null = null

  const signature = computed(() => querySignature(query()))
  // данные есть, но относятся к прежним параметрам: интерфейс показывает «обновляем»
  const outdated = computed(() => data.value !== null && loadedFor.value !== signature.value)

  async function load() {
    controller?.abort()
    const current = new AbortController()
    controller = current
    const currentQuery = query()
    const sig = querySignature(currentQuery)
    pending.value = true

    try {
      const result = await guard.run(() => fetcher(currentQuery, current.signal))
      if (result.stale) return
      data.value = result.value
      loadedFor.value = sig
      error.value = null
    } catch (e) {
      // отмена нашего же запроса не ошибка
      if (current.signal.aborted) return
      error.value = e
    } finally {
      if (controller === current) {
        pending.value = false
        controller = null
      }
    }
  }

  watch(signature, () => {
    load()
  })

  if (immediate) load()
  onScopeDispose(() => controller?.abort())

  return { data, error, pending, outdated, signature, refresh: load }
}
