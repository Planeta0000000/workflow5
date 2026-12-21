import { defineStore } from 'pinia'
import { useRequestUiStore } from '~/stores/requestUi'
import type { SessionUser } from '#shared/types/api'
import type { LoginInput, ProfileInput, RegisterInput } from '#shared/utils/schemas'
import { errorStatus } from '~/utils/api-error'
import { clearAllDrafts } from '~/utils/drafts'
import { announceSessionEnd } from '~/utils/session-sync'

type Fetcher = typeof $fetch

function failureReason(error: unknown) {
  return (error as { data?: { data?: { reason?: string } } } | null)?.data?.data?.reason
}

// текущий пользователь нужен шапке, профилю, правам в интерфейсе и защите страниц
export const useSessionStore = defineStore('session', () => {
  const user = ref<SessionUser | null>(null)
  const loaded = ref(false)
  const expired = ref(false)
  // когда сессия проверялась в последний раз: по этому времени middleware решает, пора ли проверить снова
  const checkedAt = ref(0)

  // на сервере запрос идёт с cookie посетителя, поэтому fetcher передаётся снаружи
  async function fetchMe(fetcher: Fetcher = $fetch) {
    try {
      user.value = await fetcher<SessionUser>('/api/auth/me')
      expired.value = false
    } catch (error) {
      const status = errorStatus(error)
      // временный сбой (500, нет сети) не должен выкидывать пользователя, который уже вошёл
      const transient = loaded.value && user.value !== null && (status === null || status >= 500)
      if (!transient) {
        user.value = null
        expired.value = failureReason(error) === 'expired'
      }
    }
    loaded.value = true
    checkedAt.value = Date.now()
  }

  async function login(body: LoginInput) {
    // данные прошлого пользователя не должны просочиться к новому
    resetClientState()
    user.value = await $fetch<SessionUser>('/api/auth/login', { method: 'POST', body })
    loaded.value = true
    expired.value = false
    checkedAt.value = Date.now()
  }

  async function register(body: RegisterInput) {
    resetClientState()
    user.value = await $fetch<SessionUser>('/api/auth/register', { method: 'POST', body })
    loaded.value = true
    expired.value = false
    checkedAt.value = Date.now()
  }

  // выход считается выполненным, только когда сервер удалил сессию (или её и так уже не было).
  // Если сервер не ответил, пользователь остаётся в системе и видит ошибку: иначе cookie осталась бы действующей.
  async function logout() {
    try {
      await $fetch('/api/auth/logout', { method: 'POST' })
    } catch (error) {
      if (errorStatus(error) !== 401) throw error
    }
    clear()
    announceSessionEnd('logout')
  }

  async function updateProfile(body: ProfileInput) {
    user.value = await $fetch<SessionUser>('/api/users/me', { method: 'PATCH', body })
  }

  // всё, что привязано к пользователю в браузере: кэш запросов, значения до ответа сервера, черновики
  function resetClientState() {
    if (!import.meta.client) return
    clearNuxtData()
    clearAllDrafts()
    useRequestUiStore().reset()
  }

  function clear() {
    user.value = null
    resetClientState()
  }

  return { user, loaded, expired, checkedAt, fetchMe, login, register, logout, updateProfile, clear }
})
