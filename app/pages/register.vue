<script setup lang="ts">
import { registerSchema } from '#shared/utils/schemas'
import { useSessionStore } from '~/stores/session'
import { errorStatus, serverMessage } from '~/utils/api-error'
import { fieldErrors } from '~/utils/forms'

definePageMeta({ layout: 'public' })
useHead({ title: 'Регистрация: WorkFlow' })

const session = useSessionStore()

const form = reactive({ name: '', company: '', email: '', password: '' })
const errors = ref<Record<string, string>>({})
const formError = ref('')
const pending = ref(false)

async function onSubmit() {
  formError.value = ''
  const result = registerSchema.safeParse(form)
  if (!result.success) {
    errors.value = fieldErrors(result.error)
    return
  }
  errors.value = {}

  pending.value = true
  try {
    await session.register(result.data)
    await navigateTo('/requests')
  } catch (error) {
    const status = errorStatus(error)
    if (status === 409) errors.value = { email: serverMessage(error) ?? 'Эта почта уже занята.' }
    else if (status === 422) formError.value = serverMessage(error) ?? 'Проверьте введённые данные.'
    else formError.value = 'Сервис временно недоступен. Попробуйте ещё раз.'
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <div class="auth">
    <div class="auth-card">
      <h1>Создать аккаунт</h1>
      <p class="muted">Зарегистрируйтесь, чтобы отправлять заявки</p>

      <form class="form" novalidate @submit.prevent="onSubmit">
        <div class="field">
          <label for="reg-name">Имя</label>
          <input
            id="reg-name"
            v-model="form.name"
            class="input"
            type="text"
            placeholder="Мария Смирнова"
            autocomplete="name"
            :disabled="pending"
            :aria-invalid="!!errors.name"
            :aria-describedby="errors.name ? 'reg-name-error' : undefined"
          />
          <span v-if="errors.name" id="reg-name-error" class="field__error">{{ errors.name }}</span>
        </div>

        <div class="field">
          <label for="reg-company">Компания</label>
          <input
            id="reg-company"
            v-model="form.company"
            class="input"
            type="text"
            placeholder="АО «Вектор»"
            autocomplete="organization"
            :disabled="pending"
            :aria-invalid="!!errors.company"
            :aria-describedby="errors.company ? 'reg-company-error' : undefined"
          />
          <span v-if="errors.company" id="reg-company-error" class="field__error">{{ errors.company }}</span>
        </div>

        <div class="field">
          <label for="reg-email">Электронная почта</label>
          <input
            id="reg-email"
            v-model="form.email"
            class="input"
            type="email"
            placeholder="0000@mail.demo"
            autocomplete="email"
            :disabled="pending"
            :aria-invalid="!!errors.email"
            :aria-describedby="errors.email ? 'reg-email-error' : undefined"
          />
          <span v-if="errors.email" id="reg-email-error" class="field__error">{{ errors.email }}</span>
        </div>

        <div class="field">
          <label for="reg-password">Пароль</label>
          <input
            id="reg-password"
            v-model="form.password"
            class="input"
            type="password"
            placeholder="Не короче 8 символов"
            autocomplete="new-password"
            :disabled="pending"
            :aria-invalid="!!errors.password"
            :aria-describedby="errors.password ? 'reg-password-error' : undefined"
          />
          <span v-if="errors.password" id="reg-password-error" class="field__error">{{ errors.password }}</span>
        </div>

        <p v-if="formError" class="error-box" role="alert">{{ formError }}</p>

        <button type="submit" class="btn btn--primary" :disabled="pending">
          {{ pending ? 'Создаём...' : 'Зарегистрироваться' }}
        </button>
      </form>

      <p class="auth-card__foot muted">Уже есть аккаунт? <NuxtLink to="/login">Войти</NuxtLink></p>
    </div>
  </div>
</template>
