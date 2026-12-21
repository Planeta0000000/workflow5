import { usePreferencesStore } from '~/stores/preferences'
import { useSessionStore } from '~/stores/session'
import type { SessionUser } from '#shared/types/api'

const guest: SessionUser = { id: 0, name: '', email: '', role: 'client', customerId: null, customerName: null }

// компоненты берут пользователя и настройки отсюда, а хранятся они в Pinia
export function useUser() {
  const session = useSessionStore()
  const { density } = storeToRefs(usePreferencesStore())

  const user = computed(() => session.user ?? guest)
  const role = computed(() => user.value.role)
  const isAuthorized = computed(() => session.user !== null)

  const initials = computed(() =>
    user.value.name
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0]!.toUpperCase())
      .slice(0, 2)
      .join('')
  )

  return { user, role, density, isAuthorized, initials }
}
