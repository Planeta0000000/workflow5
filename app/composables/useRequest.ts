import type { RequestDetailDto } from '#shared/types/api'
import { useRequestUiStore } from '~/stores/requestUi'
import { applyOverrides, mapRequest } from '~/utils/api-mappers'
import { describeApiError, isNotFound } from '~/utils/api-error'
import { firstValue } from '~/utils/query'

// одна заявка: загрузка, повтор после ошибки и отправка комментария
export function useRequest(id: number) {
  const route = useRoute()
  const ui = useRequestUiStore()

  const simulate = computed(() => firstValue(route.query.simulate))
  const mutation = computed(() => firstValue(route.query.mutation))
  const retried = ref(false)

  const query = computed(() => ({
    simulate: simulate.value,
    retry: simulate.value && retried.value ? 1 : undefined
  }))

  const response = useFetch<RequestDetailDto>(`/api/requests/${id}`, {
    key: `request-${id}`,
    query,
    server: false,
    $fetch: globalThis.$fetch,
    lazy: true
  })

  const request = computed(() =>
    response.data.value ? applyOverrides(mapRequest(response.data.value), ui.overrides[id]) : null
  )
  const error = computed(() => describeApiError(response.error.value, 'detail'))
  const notFound = computed(() => isNotFound(response.error.value))
  const loading = computed(() => !error.value && !request.value)

  function retry() {
    const before = query.value.retry
    retried.value = true
    if (query.value.retry === before) response.refresh()
  }

  // clientKey одинаков у всех повторов одного и того же текста: сервер не создаст второй комментарий.
  // retry=1 говорит серверу в режиме разработки, что это повторная отправка
  async function addComment(text: string, clientKey: string, repeated: boolean) {
    await $fetch('/api/comments', {
      method: 'POST',
      body: { requestId: id, text, clientKey },
      query: { mutation: mutation.value, retry: repeated ? 1 : undefined }
    })
    await response.refresh()
  }

  return { request, loading, error, notFound, retry, addComment }
}
