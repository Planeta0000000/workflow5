<script setup lang="ts">
import type { CategoryDto, CustomerDto } from '#shared/types/api'
import { PRIORITIES, type RequestPriority } from '#shared/utils/constants'
import { createRequestSchema, type CreateRequestInput } from '#shared/utils/schemas'
import { clearDraft, readDraft, writeDraft } from '~/utils/drafts'
import { fieldErrors } from '~/utils/forms'

const DRAFT = 'new-request'

const props = defineProps<{
  categories: CategoryDto[]
  customers?: CustomerDto[]
  showCustomer: boolean
  // идёт отправка: кнопка заблокирована и показывает «Создаём…»
  pending?: boolean
  // текст ошибки после неудачной отправки; введённые данные при этом сохраняются
  failed?: string
}>()
const emit = defineEmits<{ submit: [value: CreateRequestInput]; cancel: [] }>()

const title = ref('')
const customerId = ref<number | ''>(props.customers?.[0]?.id ?? '')
const categoryId = ref<number | ''>('')
const description = ref('')
const priority = ref<RequestPriority>('normal')
const errors = ref<Record<string, string>>({})

// черновик переживает обновление страницы: введённое не теряется
interface Draft {
  title: string
  customerId: number | ''
  categoryId: number | ''
  description: string
  priority: RequestPriority
}
const draft = readDraft<Draft>(DRAFT)
if (draft) {
  title.value = draft.title ?? ''
  description.value = draft.description ?? ''
  if (PRIORITIES.includes(draft.priority)) priority.value = draft.priority
  if (draft.categoryId !== '' && props.categories.some((c) => c.id === draft.categoryId)) categoryId.value = draft.categoryId
  if (draft.customerId !== '') customerId.value = draft.customerId
}

watch([title, customerId, categoryId, description, priority], () => {
  writeDraft(DRAFT, {
    title: title.value,
    customerId: customerId.value,
    categoryId: categoryId.value,
    description: description.value,
    priority: priority.value
  } satisfies Draft)
})

// категории приходят позже формы, поэтому сохранённая категория подставляется, когда список загрузился
watch(
  () => props.categories,
  (list) => {
    if (categoryId.value === '' && draft?.categoryId && list.some((c) => c.id === draft.categoryId)) {
      categoryId.value = draft.categoryId
    }
  }
)

// ошибка поля исчезает, как только его начали исправлять
for (const [field, source] of [['title', title], ['categoryId', categoryId], ['description', description]] as const) {
  watch(source, () => {
    if (errors.value[field]) {
      const { [field]: _removed, ...rest } = errors.value
      errors.value = rest
    }
  })
}

const hasErrors = computed(() => Object.keys(errors.value).length > 0)

function onCancel() {
  clearDraft(DRAFT)
  emit('cancel')
}

watch(
  () => props.customers,
  (list) => {
    if (customerId.value === '' && list?.length) customerId.value = list[0]!.id
  }
)

function onSubmit() {
  if (props.pending) return
  const result = createRequestSchema.safeParse({
    title: title.value,
    description: description.value,
    categoryId: categoryId.value === '' ? undefined : categoryId.value,
    priority: priority.value,
    customerId: props.showCustomer && customerId.value !== '' ? customerId.value : undefined
  })
  if (!result.success) {
    errors.value = fieldErrors(result.error)
    return
  }
  errors.value = {}
  emit('submit', result.data)
}
</script>

<template>
  <form class="form" novalidate @submit.prevent="onSubmit">
    <p class="modal__lead">
      {{ showCustomer ? 'Заявку можно создать от имени клиента.' : 'Опишите проблему — оператор назначит исполнителя.' }}
    </p>

    <div v-if="showCustomer" class="field">
      <label for="req-customer">Клиент</label>
      <select id="req-customer" v-model="customerId" class="input select">
        <option v-for="c in customers" :key="c.id" :value="c.id">{{ c.name }}</option>
      </select>
    </div>

    <fieldset class="form__fieldset" :disabled="pending">
    <div class="field">
      <label for="req-title">Название</label>
      <input
        id="req-title"
        v-model="title"
        class="input"
        type="text"
        data-autofocus
        :aria-invalid="!!errors.title"
        :aria-describedby="errors.title ? 'req-title-error' : undefined"
      />
      <span v-if="errors.title" id="req-title-error" class="field__error">{{ errors.title }}</span>
    </div>

    <div class="field">
      <label for="req-category">Категория</label>
      <select
        id="req-category"
        v-model="categoryId"
        class="input select"
        :aria-invalid="!!errors.categoryId"
        :aria-describedby="errors.categoryId ? 'req-category-error' : undefined"
      >
        <option value="" disabled>Выберите категорию</option>
        <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
      </select>
      <span v-if="errors.categoryId" id="req-category-error" class="field__error">{{ errors.categoryId }}</span>
    </div>

    <div class="field">
      <label for="req-description">Описание</label>
      <textarea
        id="req-description"
        v-model="description"
        class="input"
        :aria-invalid="!!errors.description"
        :aria-describedby="errors.description ? 'req-description-error' : undefined"
      />
      <span v-if="errors.description" id="req-description-error" class="field__error">{{ errors.description }}</span>
    </div>

    <div class="field">
      <label for="req-priority">Приоритет</label>
      <select id="req-priority" v-model="priority" class="input select">
        <option v-for="p in PRIORITIES" :key="p" :value="p">{{ priorityLabels[p] }}</option>
      </select>
    </div>

    </fieldset>

    <p v-if="failed" class="error-box" role="alert">{{ failed }}</p>

    <div class="form__actions">
      <button type="button" class="btn btn--secondary" :disabled="pending" @click="onCancel">Отмена</button>
      <button type="submit" class="btn btn--primary" :disabled="pending || hasErrors" :aria-busy="pending">
        {{ pending ? 'Создаём…' : failed ? 'Повторить' : 'Создать заявку' }}
      </button>
    </div>
  </form>
</template>
