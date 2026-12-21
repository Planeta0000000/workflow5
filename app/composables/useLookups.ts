import type { CategoryDto, CustomerDto, ListResponse, UserDto } from '#shared/types/api'

// справочники для форм: категории нужны всем, клиенты и исполнители только сотрудникам
export function useCategories() {
  const { data } = useFetch<ListResponse<CategoryDto>>('/api/categories', { key: 'categories', server: false, $fetch: globalThis.$fetch, lazy: true })
  return computed(() => data.value?.items ?? [])
}

export function useCustomers(enabled: boolean) {
  const { data } = useFetch<ListResponse<CustomerDto>>('/api/customers', {
    key: 'customers',
    server: false,
    $fetch: globalThis.$fetch,
    lazy: true,
    immediate: enabled
  })
  return computed(() => data.value?.items ?? [])
}

export function useAgents(enabled: boolean) {
  const { data } = useFetch<ListResponse<UserDto>>('/api/users', {
    key: 'agents',
    query: { role: 'agent' },
    server: false,
    $fetch: globalThis.$fetch,
    lazy: true,
    immediate: enabled
  })
  return computed(() => data.value?.items ?? [])
}
