<script setup lang="ts">
import type { ListResponse, UserDto } from '#shared/types/api'
import { ROLES, type Role } from '#shared/utils/constants'
import { serverMessage } from '~/utils/api-error'

definePageMeta({ roles: ['admin'] })
useHead({ title: 'Пользователи: WorkFlow' })

const { user: me } = useUser()
const { data, status, error, refresh } = useFetch<ListResponse<UserDto>>('/api/users', {
  key: 'users-admin',
  server: false,
  $fetch: globalThis.$fetch,
  lazy: true
})

const message = ref('')
const busyId = ref<number | null>(null)

async function update(id: number, body: { active?: boolean; role?: Role }) {
  busyId.value = id
  message.value = ''
  try {
    await $fetch(`/api/users/${id}`, { method: 'PATCH', body })
    await refresh()
  } catch (e) {
    message.value = serverMessage(e) ?? 'Не удалось сохранить изменения.'
  } finally {
    busyId.value = null
  }
}

const roleValue = (e: Event) => (e.target as HTMLSelectElement).value as Role
</script>

<template>
  <div>
    <header class="page-head">
      <h1>Пользователи</h1>
      <p>Роли и доступ сотрудников и клиентов</p>
    </header>

    <p v-if="message" class="error-box" role="alert" style="margin-bottom: 16px">{{ message }}</p>

    <ListLoading v-if="status === 'idle' || status === 'pending'" />

    <StateBox v-else-if="error" icon="error" title="Не удалось загрузить пользователей" text="Попробуйте ещё раз.">
      <button type="button" class="btn btn--primary" @click="refresh()">Повторить загрузку</button>
    </StateBox>

    <div v-else class="table-card table-card--always">
      <table class="data-table">
        <caption class="visually-hidden">Пользователи</caption>
        <thead>
          <tr>
            <th scope="col">Имя</th>
            <th scope="col">Почта</th>
            <th scope="col">Роль</th>
            <th scope="col">Состояние</th>
            <th scope="col">Действие</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="u in data?.items ?? []" :key="u.id" class="no-link">
            <td class="row-link">{{ u.name }}</td>
            <td>{{ u.email }}</td>
            <td>
              <select
                class="input select input--sm"
                :aria-label="`Роль: ${u.name}`"
                :value="u.role"
                :disabled="busyId === u.id || u.id === me.id"
                @change="update(u.id, { role: roleValue($event) })"
              >
                <option v-for="r in ROLES" :key="r" :value="r">{{ roleLabels[r] }}</option>
              </select>
            </td>
            <td>
              <span class="badge" :class="u.active ? 'badge--resolved' : 'badge--closed'">
                {{ u.active ? 'Активен' : 'Деактивирован' }}
              </span>
            </td>
            <td>
              <button
                type="button"
                class="btn btn--secondary btn--sm"
                :disabled="busyId === u.id || u.id === me.id"
                @click="update(u.id, { active: !u.active })"
              >
                {{ u.active ? 'Деактивировать' : 'Активировать' }}
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
