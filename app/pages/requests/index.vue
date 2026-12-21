<script setup lang="ts">
import type { CreateRequestInput } from '#shared/utils/schemas'
import { canCreateRequest, isStaff } from '#shared/utils/permissions'
import { describeCreateError } from '~/utils/api-error'
import { clearDraft } from '~/utils/drafts'

useHead({ title: 'Заявки: WorkFlow' })

const { user, role, density } = useUser()
const {
  filters, searchInput, setFilters, resetFilters, hasFilters,
  page, loading, refreshing, error, retry, createRequest
} = useRequests()

const staff = computed(() => isStaff(role.value))
const mayCreate = computed(() => canCreateRequest(role.value))
const categories = useCategories()
const customers = useCustomers(isStaff(user.value.role))

const modalOpen = ref(false)
const created = ref('')
const createFailed = ref('')
const { pending: creating, submit: submitOnce } = useSubmitOnce()
const createRepeated = ref(false)

// сводка и расширенные фильтры есть только у сотрудников, у клиента и исполнителя короткая страница
const detailed = computed(() => staff.value && !!page.value && page.value.total > 0 && !error.value)
const nothingFound = computed(() => !!page.value && page.value.total === 0 && !error.value)
const layout = computed(() => (detailed.value ? 'full' : staff.value ? 'short' : 'four'))

const heading = computed(() =>
  detailed.value ? 'Рабочий день под контролем' : role.value === 'client' ? 'Мои заявки' : 'Заявки'
)
const subheading = computed(() =>
  detailed.value
    ? 'Заявки, которые требуют вашего внимания'
    : role.value === 'agent'
      ? 'Назначенные вам обращения'
      : 'Все обращения в одном месте'
)

async function onCreate(body: CreateRequestInput) {
  createFailed.value = ''
  // второе нажатие во время отправки игнорируется; повтор той же формы уходит с тем же ключом, дубля не будет
  const outcome = await submitOnce(body, (clientKey) => createRequest(body, clientKey, createRepeated.value))
  if (outcome.status === 'skipped') return

  if (outcome.status === 'ok') {
    modalOpen.value = false
    createRepeated.value = false
    clearDraft('new-request')
    created.value = `Заявка #${outcome.value} создана`
    return
  }

  createRepeated.value = true
  createFailed.value = describeCreateError(outcome.error)
}

function closeModal() {
  // во время отправки окно не закрывается: иначе пользователь не узнает, создалась ли заявка
  if (creating.value) return
  modalOpen.value = false
}

function openModal() {
  createFailed.value = ''
  createRepeated.value = false
  modalOpen.value = true
}
</script>

<template>
  <div>
    <header class="page-head">
      <h1>{{ heading }}</h1>
      <p>{{ subheading }}</p>
    </header>

    <NoticeBanner />

    <p v-if="density === 'compact'" class="banner" role="status">Плотность списка: компактная</p>

    <template v-if="detailed && page">
      <p v-if="page.hasIncomplete" class="banner" role="status">
        Часть данных заявки недоступна. Остальные обращения отображаются.
      </p>

      <div v-if="filters.q.trim()" class="banner" role="status">
        <span>По запросу «{{ filters.q.trim() }}» найдено: {{ page.total }}</span>
        <button type="button" class="btn btn--secondary btn--sm" @click="setFilters({ q: '' })">Сбросить поиск</button>
      </div>

      <StatsRow :summary="page.summary" />
      <h2 class="section-title">Заявки</h2>
    </template>

    <p v-if="created" class="notice" role="status">{{ created }}</p>

    <button v-if="mayCreate" type="button" class="btn btn--primary" @click="openModal">Создать заявку</button>

    <RequestFilters v-model:search="searchInput" :layout="layout" :filters="filters" @change="setFilters($event)" />

    <ListLoading v-if="loading" />

    <StateBox v-else-if="error" icon="error" :title="error.title" :text="error.text">
      <button type="button" class="btn btn--primary" @click="retry">Повторить загрузку</button>
    </StateBox>

    <StateBox
      v-else-if="nothingFound && hasFilters"
      icon="search"
      title="Ничего не найдено"
      text="Попробуйте изменить запрос или сбросить фильтры."
    >
      <button type="button" class="btn btn--secondary" @click="resetFilters">Сбросить фильтры</button>
    </StateBox>

    <StateBox
      v-else-if="nothingFound"
      icon="empty"
      title="Заявок пока нет"
      :text="role === 'agent' ? 'Назначенные вам обращения появятся здесь.' : 'Обращения появятся здесь после создания.'"
    >
      <button v-if="mayCreate" type="button" class="btn btn--primary" @click="openModal">Создать заявку</button>
    </StateBox>

    <div v-else-if="page" :class="{ 'is-busy': refreshing }" :aria-busy="refreshing">
      <RequestTable :items="page.items" />
      <Pagination
        :page="page.page"
        :total-pages="page.totalPages"
        :total="page.total"
        :from="page.from"
        :to="page.to"
        @update:page="setFilters({ page: $event })"
      />
    </div>

    <BaseModal :open="modalOpen" title="Новая заявка" @close="closeModal">
      <RequestForm
        :categories="categories"
        :customers="customers"
        :show-customer="staff"
        :pending="creating"
        :failed="createFailed"
        @submit="onCreate"
        @cancel="closeModal"
      />
    </BaseModal>
  </div>
</template>
