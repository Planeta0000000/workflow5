import type { RequestsResponse } from '#shared/types/api'
import type { CreateRequestInput } from '#shared/utils/schemas'
import type { RequestFilters } from '~/types/models'
import { useRequestUiStore } from '~/stores/requestUi'
import { mapRequestsPage } from '~/utils/api-mappers'
import { describeApiError } from '~/utils/api-error'
import { filtersToApiQuery, filtersToQuery, firstValue, parseFilters } from '~/utils/query'

// список заявок: фильтры живут в адресной строке, данные приходят с API
export function useRequests() {
  const route = useRoute()
  const router = useRouter()
  const ui = useRequestUiStore()

  const filters = computed(() => parseFilters(route.query))
  const simulate = computed(() => firstValue(route.query.simulate))
  const retried = ref(false)

  const apiQuery = computed(() => ({
    ...filtersToApiQuery(filters.value),
    simulate: simulate.value,
    retry: simulate.value && retried.value ? 1 : undefined
  }))

  // useLatestResource отбрасывает ответ, если пока он шёл, параметры поиска уже изменились
  const response = useLatestResource({
    query: () => apiQuery.value,
    fetcher: (query, signal) => $fetch<RequestsResponse>('/api/requests', { query, signal })
  })

  // кнопки «обновить» в баннере и после изменений просят перезагрузить список по ключу
  const nuxtApp = useNuxtApp()
  const stopRefresh = nuxtApp.hook('app:data:refresh', async (keys) => {
    if (!keys || keys.includes('requests-list')) await response.refresh()
  })
  onScopeDispose(stopRefresh)

  const page = computed(() => (response.data.value ? mapRequestsPage(response.data.value, ui.overrides) : null))
  const error = computed(() => describeApiError(response.error.value, 'list'))
  const loading = computed(() => !error.value && !page.value)
  // данные на экране относятся к прежним параметрам или идёт обновление
  const refreshing = computed(() => (response.pending.value || response.outdated.value) && !!page.value)

  const hasFilters = computed(
    () =>
      filters.value.q.trim() !== '' ||
      filters.value.status !== 'all' ||
      filters.value.priority !== 'all' ||
      filters.value.assign !== 'all'
  )

  function setFilters(patch: Partial<RequestFilters>, replace = false) {
    const next: RequestFilters = { ...filters.value, ...patch }
    if (!('page' in patch)) next.page = 1

    const query: Record<string, string> = filtersToQuery(next)
    if (simulate.value) query.simulate = simulate.value

    const same =
      Object.keys(query).length === Object.keys(route.query).length &&
      Object.entries(query).every(([key, value]) => route.query[key] === value)
    if (same) return

    return replace ? router.replace({ query }) : router.push({ query })
  }

  function resetFilters() {
    return setFilters({ q: '', status: 'all', priority: 'all', assign: 'all' })
  }

  // поле поиска обновляет адрес только после паузы в наборе
  const searchInput = ref(filters.value.q)
  const debouncedSearch = useDebounce(searchInput, 400)

  watch(debouncedSearch, (value) => {
    if (value.trim() !== filters.value.q) setFilters({ q: value }, true)
  })

  // адрес изменили снаружи (назад в истории, сброс), поле подхватывает значение
  watch(
    () => filters.value.q,
    (q) => {
      if (q !== debouncedSearch.value.trim()) searchInput.value = q
    }
  )

  // если страницы с таким номером нет, сервер вернул последнюю, подтягиваем адрес
  watch(
    () => page.value?.page,
    (current) => {
      if (current && current !== filters.value.page) setFilters({ page: current }, true)
    }
  )

  function retry() {
    const before = apiQuery.value.retry
    retried.value = true
    if (apiQuery.value.retry === before) response.refresh()
  }

  // clientKey делает повторную отправку безопасной: сервер вернёт уже созданную заявку, а не заведёт вторую
  async function createRequest(body: CreateRequestInput, clientKey: string, repeated = false) {
    const created = await $fetch<{ id: number }>('/api/requests', {
      method: 'POST',
      body: { ...body, clientKey },
      // retry=1 говорит серверу в режиме разработки, что это повторная отправка
      query: { mutation: firstValue(route.query.mutation), retry: repeated ? 1 : undefined }
    })
    await response.refresh()
    return created.id
  }

  return {
    filters,
    searchInput,
    setFilters,
    resetFilters,
    hasFilters,
    page,
    loading,
    refreshing,
    error,
    retry,
    createRequest
  }
}

// три последние заявки и счётчики для страницы «Обзор»
export function useLatestRequests() {
  const ui = useRequestUiStore()

  const response = useFetch<RequestsResponse>('/api/requests', {
    key: 'requests-latest',
    query: { sort: 'new', page: 1, pageSize: 3 },
    server: false,
    $fetch: globalThis.$fetch,
    lazy: true
  })

  const page = computed(() => (response.data.value ? mapRequestsPage(response.data.value, ui.overrides) : null))
  const error = computed(() => describeApiError(response.error.value, 'list'))
  const loading = computed(() => !error.value && !page.value)

  return { page, loading, error, retry: () => response.refresh() }
}
