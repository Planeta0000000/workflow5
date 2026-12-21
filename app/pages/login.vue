<script setup lang="ts">
import { loginSchema } from '#shared/utils/schemas'
import { useSessionStore } from '~/stores/session'
import { errorStatus, serverMessage } from '~/utils/api-error'
import { fieldErrors, safeRedirect } from '~/utils/forms'

definePageMeta({ layout: 'public' })
useHead({ title: 'Вход: WorkFlow' })

const route = useRoute()
const session = useSessionStore()

const email = ref('')
const password = ref('')
const errors = ref<Record<string, string>>({})
const formError = ref('')
const pending = ref(false)

const expired = computed(() => route.query.reason === 'expired')

async function onSubmit() {
  formError.value = ''
  const result = loginSchema.safeParse({ email: email.value, password: password.value })
  if (!result.success) {
    errors.value = fieldErrors(result.error)
    return
  }
  errors.value = {}

  pending.value = true
  try {
    await session.login(result.data)
    await navigateTo(safeRedirect(route.query.redirect))
  } catch (error) {
    const status = errorStatus(error)
    formError.value =
      status === 401 || status === 403 || status === 429
        ? (serverMessage(error) ?? 'Не удалось войти.')
        : 'Сервис временно недоступен. Попробуйте ещё раз.'
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <div class="auth">
    <div class="auth-card">
      <h1>С возвращением</h1>
      <p class="muted">Войдите для работы с заявками</p>

      <p v-if="expired" class="session-note" role="status">Сессия истекла. Войдите снова, чтобы продолжить работу.</p>

      <form class="form" novalidate @submit.prevent="onSubmit">
        <div class="field">
          <label for="login-email">Электронная почта</label>
          <input
            id="login-email"
            v-model="email"
            class="input"
            type="email"
            placeholder="0000@mail.demo"
            autocomplete="email"
            :disabled="pending"
            :aria-invalid="!!errors.email"
            :aria-describedby="errors.email ? 'login-email-error' : undefined"
          />
          <span v-if="errors.email" id="login-email-error" class="field__error">{{ errors.email }}</span>
        </div>

        <div class="field">
          <label for="login-password">Пароль</label>
          <input
            id="login-password"
            v-model="password"
            class="input"
            type="password"
            placeholder="••••••••"
            autocomplete="current-password"
            :disabled="pending"
            :aria-invalid="!!errors.password"
            :aria-describedby="errors.password ? 'login-password-error' : undefined"
          />
          <span v-if="errors.password" id="login-password-error" class="field__error">{{ errors.password }}</span>
        </div>

        <p v-if="formError" class="error-box" role="alert">{{ formError }}</p>

        <button type="submit" class="btn btn--primary" :disabled="pending">
          {{ pending ? 'Входим...' : 'Войти' }}
        </button>
      </form>

      <p class="auth-card__foot muted">
        Нет аккаунта? <NuxtLink to="/register">Зарегистрироваться</NuxtLink>
      </p>
    </div>
  </div>
</template>
