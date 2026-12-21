<script setup lang="ts">
import { profileSchema } from '#shared/utils/schemas'
import { useSessionStore } from '~/stores/session'
import { errorStatus, serverMessage } from '~/utils/api-error'
import { fieldErrors } from '~/utils/forms'

useHead({ title: 'Профиль: WorkFlow' })

const session = useSessionStore()
const { user, density, initials } = useUser()

const name = ref(user.value.name)
const email = ref(user.value.email)
const errors = ref<Record<string, string>>({})
const formError = ref('')
const saved = ref(false)
const pending = ref(false)

watch([name, email], () => {
  saved.value = false
})

async function save() {
  formError.value = ''
  const result = profileSchema.safeParse({ name: name.value, email: email.value })
  if (!result.success) {
    errors.value = fieldErrors(result.error)
    return
  }
  errors.value = {}

  pending.value = true
  try {
    await session.updateProfile(result.data)
    name.value = user.value.name
    email.value = user.value.email
    saved.value = true
  } catch (error) {
    const status = errorStatus(error)
    if (status === 409) errors.value = { email: serverMessage(error) ?? 'Эта почта уже занята.' }
    else formError.value = serverMessage(error) ?? 'Не удалось сохранить изменения. Попробуйте ещё раз.'
  } finally {
    pending.value = false
  }
}

const logoutError = ref('')
const loggingOut = ref(false)

async function logout() {
  if (loggingOut.value) return
  loggingOut.value = true
  logoutError.value = ''
  try {
    await session.logout()
    await navigateTo('/login', { replace: true })
  } catch {
    // сервер не подтвердил выход: пользователь остаётся в системе и знает об этом
    logoutError.value = 'Не удалось выйти из аккаунта. Вы остаётесь в системе, попробуйте ещё раз.'
  } finally {
    loggingOut.value = false
  }
}
</script>

<template>
  <div>
    <header class="page-head">
      <h1>Профиль</h1>
      <p>Ваши данные и настройки интерфейса</p>
    </header>

    <div class="profile-stack">
      <form class="panel form profile-form" novalidate @submit.prevent="save">
        <span class="avatar avatar--lg" aria-hidden="true">{{ initials }}</span>

        <div class="field">
          <label for="pf-name">Имя</label>
          <input
            id="pf-name"
            v-model="name"
            class="input"
            type="text"
            autocomplete="name"
            :aria-invalid="!!errors.name"
            :aria-describedby="errors.name ? 'pf-name-error' : undefined"
          />
          <span v-if="errors.name" id="pf-name-error" class="field__error">{{ errors.name }}</span>
        </div>

        <div class="field">
          <label for="pf-email">Электронная почта</label>
          <input
            id="pf-email"
            v-model="email"
            class="input"
            type="email"
            autocomplete="email"
            :aria-invalid="!!errors.email"
            :aria-describedby="errors.email ? 'pf-email-error' : undefined"
          />
          <span v-if="errors.email" id="pf-email-error" class="field__error">{{ errors.email }}</span>
        </div>

        <p class="profile-role">Роль: {{ roleLabels[user.role].toLowerCase() }}</p>

        <p v-if="formError" class="error-box" role="alert">{{ formError }}</p>
        <p v-if="saved" class="notice" role="status" style="margin: 0">Изменения сохранены</p>

        <div class="form__actions">
          <button type="submit" class="btn btn--primary" :disabled="pending">Сохранить изменения</button>
        </div>
      </form>

      <section class="panel form profile-form" aria-labelledby="ui-title">
        <h2 id="ui-title" style="margin-bottom: 0">Настройки интерфейса</h2>

        <div class="field">
          <label for="pf-density">Плотность списка</label>
          <select id="pf-density" v-model="density" class="input select">
            <option value="comfortable">Комфортная</option>
            <option value="compact">Компактная</option>
          </select>
        </div>
      </section>

      <div>
        <p v-if="logoutError" class="error-box" role="alert" style="margin-bottom: 12px">{{ logoutError }}</p>
        <button type="button" class="btn btn--secondary" :disabled="loggingOut" @click="logout">Выйти из аккаунта</button>
      </div>
    </div>
  </div>
</template>
