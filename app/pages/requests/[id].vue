<script setup lang="ts">
import type { RequestStatus } from '#shared/utils/constants'
import { canAssign, canChangePriority } from '#shared/utils/permissions'
import { availableTransitions } from '#shared/utils/status-rules'
import { useRequestUiStore } from '~/stores/requestUi'
import type { RequestPriority } from '~/types/models'
import { clearDraft, readDraft, writeDraft } from '~/utils/drafts'
import { errorStatus, serverMessage } from '~/utils/api-error'

const route = useRoute()
const id = Number(route.params.id)

if (!Number.isInteger(id) || id < 1) {
  throw createError({ statusCode: 404, message: 'Страница не найдена', fatal: true })
}

const ui = useRequestUiStore()
const { role } = useUser()
const { request, loading, error, notFound, retry, addComment } = useRequest(id)
const mutations = useRequestMutations()

useHead({ title: `#${id}: WorkFlow` })

watch(notFound, (value) => {
  if (value) showError(createError({ statusCode: 404, message: 'Страница не найдена' }))
})

const mayAssign = computed(() => canAssign(role.value))
const mayChangePriority = computed(() => canChangePriority(role.value))
const agents = useAgents(canAssign(role.value))

// исполнители в списке: активные и тот, кто уже назначен
const assignableAgents = computed(() =>
  agents.value.filter((a) => a.active || a.id === request.value?.assigneeId)
)

const transitions = computed(() => (request.value ? availableTransitions(role.value, request.value.status) : []))
const canResolve = computed(() => transitions.value.some((t) => t.to === 'resolved'))
const canConfirm = computed(() => role.value === 'client' && transitions.value.some((t) => t.to === 'closed'))

// какое действие предлагает главная кнопка под параметрами
const mainAction = computed<'assign' | 'close' | 'status' | null>(() => {
  const r = request.value
  if (!r || r.status === 'closed') return null
  if (mayAssign.value) {
    if (!r.assigneeId && r.status === 'new') return 'assign'
    return r.status === 'resolved' ? 'close' : 'status'
  }
  if (role.value === 'agent') return transitions.value.length ? 'status' : null
  return null
})
const mainLabel = { assign: 'Назначить исполнителя', close: 'Закрыть заявку', status: 'Изменить статус' }

// черновик комментария сохраняется в sessionStorage: после обновления страницы текст не пропадает
const draftName = `comment-${id}`
const commentText = ref('')
const commentError = ref('')
const repeated = ref(false)
const { pending: sending, submit: submitOnce } = useSubmitOnce()

onMounted(() => {
  commentText.value = readDraft<string>(draftName) ?? ''
})

watch(commentText, (value) => {
  if (value) writeDraft(draftName, value)
  else clearDraft(draftName)
})

async function sendComment() {
  const text = commentText.value.trim()
  if (!text) return

  commentError.value = ''
  // повторное нажатие, пока идёт отправка, игнорируется; повтор того же текста уходит с тем же ключом
  const outcome = await submitOnce(text, (clientKey) => addComment(text, clientKey, repeated.value))
  if (outcome.status === 'skipped') return

  if (outcome.status === 'ok') {
    commentText.value = ''
    clearDraft(draftName)
    repeated.value = false
    ui.showSuccess('Комментарий отправлен')
    return
  }

  // 401 обрабатывает общий перехватчик: он отправит на вход
  if (errorStatus(outcome.error) === 401) return
  commentError.value =
    errorStatus(outcome.error) === 422
      ? (serverMessage(outcome.error) ?? 'Проверьте текст комментария.')
      : 'Не удалось отправить комментарий. Текст сохранён — попробуйте ещё раз.'
  repeated.value = true
}

// приоритет и исполнитель в параметрах у оператора и администратора
const selectValue = (e: Event) => (e.target as HTMLSelectElement).value

function onPriorityChange(e: Event) {
  const r = request.value
  if (r) mutations.changePriority(r.id, r.priority, selectValue(e) as RequestPriority)
}

const busy = ref(false)

async function onAssigneeSelect(e: Event) {
  const r = request.value
  if (!r) return
  const value = selectValue(e)
  const select = e.target as HTMLSelectElement
  if (busy.value) {
    select.value = String(r.assigneeId ?? '')
    return
  }
  busy.value = true
  const result = await mutations.assign(r.id, value === '' ? null : Number(value), undefined, r.assigneeId)
  busy.value = false
  // список мог не перерисоваться, если значение на сервере не изменилось: возвращаем выбранное в поле вручную
  if (!result.ok) select.value = String(request.value?.assigneeId ?? '')
  mutations.reportFailure(r.id, result)
}

// окна действий и ошибки внутри них
const dialog = ref<'assign' | 'status' | 'resolve' | 'close' | null>(null)
const dialogError = ref('')
const dialogPending = ref(false)

function openDialog(kind: 'assign' | 'status' | 'resolve' | 'close') {
  dialogError.value = ''
  dialog.value = kind
}

function onMainAction() {
  if (mainAction.value) openDialog(mainAction.value)
}

async function runDialog(action: () => Promise<{ ok: true } | { ok: false; message: string }>) {
  // пока действие выполняется, повторное нажатие кнопки не отправляет его второй раз
  if (dialogPending.value) return
  dialogPending.value = true
  dialogError.value = ''
  const result = await action()
  dialogPending.value = false
  if (result.ok) dialog.value = null
  else dialogError.value = result.message
}

const onAssign = (assigneeId: number, comment: string) =>
  runDialog(() => mutations.assign(id, assigneeId, comment, request.value?.assigneeId ?? null))

const onStatus = (status: RequestStatus, reason: string) =>
  runDialog(() => mutations.changeStatus(id, status, reason, request.value?.status))

async function onConfirm() {
  busy.value = true
  const result = await mutations.changeStatus(id, 'closed', undefined, request.value?.status)
  busy.value = false
  mutations.reportFailure(id, result)
}
</script>

<template>
  <div>
    <NuxtLink to="/requests" class="back-link">
      <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M8 1.5L3.5 6 8 10.5" /></svg>
      К списку заявок
    </NuxtLink>

    <DetailSkeleton v-if="loading" />

    <StateBox v-else-if="error && !notFound" icon="error" :title="error.title" :text="error.text">
      <button type="button" class="btn btn--primary" @click="retry">Повторить загрузку</button>
    </StateBox>

    <div v-else-if="request">
      <header class="detail-head">
        <h1>{{ request.title }}</h1>
      </header>

      <NoticeBanner />

      <div class="detail-head">
        <p class="detail-head__meta">#{{ request.id }} · Создана {{ formatCreated(request.createdAt) }}</p>
        <div class="detail-head__badges">
          <StatusBadge :status="request.status" />
          <PriorityBadge :priority="request.priority" />
        </div>
      </div>

      <div class="detail-layout">
        <div class="detail-main">
          <section class="panel" aria-labelledby="desc-title">
            <h2 id="desc-title">Описание проблемы</h2>
            <p class="muted">{{ request.description }}</p>
          </section>

          <section v-if="request.resolution && (request.status === 'resolved' || request.status === 'closed')" class="panel" aria-labelledby="resolution-title">
            <h2 id="resolution-title">Результат решения</h2>
            <p class="muted">{{ request.resolution }}</p>
          </section>

          <section v-if="request.waitReason && request.status === 'waiting'" class="panel" aria-labelledby="wait-title">
            <h2 id="wait-title">Причина ожидания</h2>
            <p class="muted">{{ request.waitReason }}</p>
          </section>

          <section class="panel" aria-labelledby="comments-title">
            <h2 id="comments-title">Комментарии · {{ request.comments.length }}</h2>
            <CommentList
              v-model:text="commentText"
              :comments="request.comments"
              :sending="sending"
              :error="commentError"
              @submit="sendComment"
            />
          </section>

          <section class="panel" aria-labelledby="history-title">
            <h2 id="history-title">История заявки</h2>
            <Timeline :events="request.timeline" />
          </section>
        </div>

        <aside class="detail-side">
          <section class="panel params" aria-labelledby="params-title">
            <h2 id="params-title" style="margin-bottom: 0">Параметры</h2>

            <dl>
              <dt>Клиент</dt>
              <dd>{{ request.customer }}</dd>
            </dl>
            <dl>
              <dt>Категория</dt>
              <dd>{{ request.category }}</dd>
            </dl>

            <div v-if="mayAssign" class="field">
              <label for="p-assignee">Исполнитель</label>
              <select
                id="p-assignee"
                class="input select"
                :value="request.assigneeId ?? ''"
                :disabled="busy"
                @change="onAssigneeSelect"
              >
                <option value="">Не назначен</option>
                <option v-for="a in assignableAgents" :key="a.id" :value="a.id">{{ a.name }}</option>
              </select>
            </div>
            <dl v-else>
              <dt>Исполнитель</dt>
              <dd>{{ request.assignee ?? 'Не назначен' }}</dd>
            </dl>

            <div v-if="mayChangePriority" class="field">
              <label for="p-priority">Приоритет</label>
              <select id="p-priority" class="input select" :value="request.priority" @change="onPriorityChange">
                <option v-for="(label, value) in priorityLabels" :key="value" :value="value">{{ label }}</option>
              </select>
            </div>
            <dl v-else>
              <dt>Приоритет</dt>
              <dd>{{ priorityLabels[request.priority] }}</dd>
            </dl>

            <dl>
              <dt>Срок решения</dt>
              <dd class="deadline">{{ formatDeadline(request.deadline) }}</dd>
            </dl>

            <button v-if="mainAction" type="button" class="btn btn--primary" :disabled="busy" @click="onMainAction">
              {{ mainLabel[mainAction] }}
            </button>
            <button
              v-if="role === 'agent' && canResolve"
              type="button"
              class="btn btn--secondary"
              :disabled="busy"
              @click="openDialog('resolve')"
            >
              Зафиксировать решение
            </button>
            <button v-if="canConfirm" type="button" class="btn btn--primary" :disabled="busy" @click="onConfirm">
              Подтвердить решение
            </button>
          </section>
        </aside>
      </div>

      <BaseModal :open="dialog === 'assign'" title="Назначить исполнителя" @close="dialog = null">
        <AssignDialog
          :agents="agents"
          :pending="dialogPending"
          :error="dialogError"
          @submit="onAssign"
          @cancel="dialog = null"
        />
      </BaseModal>

      <BaseModal
        :open="dialog === 'status' || dialog === 'resolve' || dialog === 'close'"
        :title="dialog === 'resolve' ? 'Зафиксировать решение' : dialog === 'close' ? 'Закрыть заявку' : 'Изменить статус'"
        @close="dialog = null"
      >
        <StatusDialog
          v-if="dialog === 'status' || dialog === 'resolve' || dialog === 'close'"
          :mode="dialog"
          :current="request.status"
          :role="role"
          :pending="dialogPending"
          :error="dialogError"
          @submit="onStatus"
          @cancel="dialog = null"
        />
      </BaseModal>
    </div>
  </div>
</template>
