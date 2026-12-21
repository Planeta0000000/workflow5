<script setup lang="ts">
import type { WorkRequest } from '~/types/models'

defineProps<{ items: WorkRequest[] }>()

const router = useRouter()

function onRowClick(e: MouseEvent, id: number) {
  if ((e.target as HTMLElement).closest('a')) return
  router.push(`/requests/${id}`)
}
</script>

<template>
  <div>
    <div class="table-card">
      <table class="data-table">
        <caption class="visually-hidden">Список заявок</caption>
        <thead>
          <tr>
            <th scope="col">Номер</th>
            <th scope="col">Заявка</th>
            <th scope="col" class="col-wide">Клиент</th>
            <th scope="col" class="col-wide">Исполнитель</th>
            <th scope="col">Статус</th>
            <th scope="col">Приоритет</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in items" :key="r.id" @click="onRowClick($event, r.id)">
            <td class="num">#{{ r.id }}</td>
            <td><NuxtLink :to="`/requests/${r.id}`" class="row-link">{{ r.title }}</NuxtLink></td>
            <td class="col-wide">{{ r.customer }}</td>
            <td class="col-wide">{{ shortName(r.assignee) }}</td>
            <td><StatusBadge :status="r.status" /></td>
            <td><PriorityBadge :priority="r.priority" /></td>
          </tr>
        </tbody>
      </table>
    </div>

    <ul class="req-cards">
      <li v-for="r in items" :key="r.id" class="req-card">
        <span class="muted">#{{ r.id }}</span>
        <NuxtLink :to="`/requests/${r.id}`" class="row-link req-card__title">{{ r.title }}</NuxtLink>
        <div class="req-card__meta">
          <span>{{ r.customer }}</span>
          <span>{{ shortName(r.assignee) }}</span>
        </div>
        <div class="req-card__badges">
          <StatusBadge :status="r.status" />
          <PriorityBadge :priority="r.priority" />
        </div>
      </li>
    </ul>
  </div>
</template>
