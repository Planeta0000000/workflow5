<script setup lang="ts">
import type { AssignFilter, RequestFilters, RequestPriority, RequestStatus } from '~/types/models'

defineProps<{ layout: 'short' | 'four' | 'full'; filters: RequestFilters }>()

const search = defineModel<string>('search', { required: true })
const emit = defineEmits<{ change: [patch: Partial<RequestFilters>] }>()

const value = (e: Event) => (e.target as HTMLSelectElement).value
</script>

<template>
  <form class="filters" :class="`filters--${layout}`" role="search" @submit.prevent>
    <div class="field field--search">
      <label for="f-search">Поиск</label>
      <input
        id="f-search"
        v-model="search"
        class="input"
        type="text"
        placeholder="Номер или название заявки"
        autocomplete="off"
      />
    </div>

    <div class="field">
      <label for="f-status">Статус</label>
      <select
        id="f-status"
        class="input select"
        :value="filters.status"
        @change="emit('change', { status: value($event) as RequestStatus | 'all' })"
      >
        <option v-for="o in statusOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
      </select>
    </div>

    <div class="field">
      <label for="f-priority">Приоритет</label>
      <select
        id="f-priority"
        class="input select"
        :value="filters.priority"
        @change="emit('change', { priority: value($event) as RequestPriority | 'all' })"
      >
        <option v-for="o in priorityOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
      </select>
    </div>

    <div v-if="layout === 'full'" class="field">
      <label for="f-assign">Назначение</label>
      <select
        id="f-assign"
        class="input select"
        :value="filters.assign"
        @change="emit('change', { assign: value($event) as AssignFilter })"
      >
        <option v-for="o in assignOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
      </select>
    </div>

    <div v-if="layout !== 'short'" class="field">
      <label for="f-sort">Сортировка</label>
      <select
        id="f-sort"
        class="input select"
        :value="filters.sort"
        @change="emit('change', { sort: value($event) as RequestFilters['sort'] })"
      >
        <option v-for="o in sortOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
      </select>
    </div>
  </form>
</template>
