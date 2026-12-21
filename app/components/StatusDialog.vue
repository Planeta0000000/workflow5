<script setup lang="ts">
import type { RequestStatus, Role } from '#shared/utils/constants'
import { availableTransitions, reasonErrors, reasonLabels } from '#shared/utils/status-rules'

const props = defineProps<{
  mode: 'status' | 'resolve' | 'close'
  current: RequestStatus
  role: Role
  pending: boolean
  error: string
}>()
const emit = defineEmits<{ submit: [status: RequestStatus, reason: string]; cancel: [] }>()

const lead = {
  status: 'Доступные действия зависят от текущего статуса.',
  resolve: 'Результат обязателен для статуса «Решена».',
  close: 'Укажите причину ручного закрытия.'
}
const submitLabel = { status: 'Сохранить', resolve: 'Отправить решение', close: 'Закрыть заявку' }

// какие переходы доступны роли, у зафиксированного решения и ручного закрытия цель одна
const transitions = computed(() => {
  const all = availableTransitions(props.role, props.current)
  if (props.mode === 'resolve') return all.filter((t) => t.to === 'resolved')
  if (props.mode === 'close') return all.filter((t) => t.to === 'closed')
  return all
})

const target = ref<RequestStatus | ''>(transitions.value[0]?.to ?? '')
const reason = ref('')
const reasonError = ref('')

const transition = computed(() => transitions.value.find((t) => t.to === target.value))
const reasonField = computed(() => transition.value?.reason)

watch(target, () => {
  reason.value = ''
  reasonError.value = ''
})

function onSubmit() {
  if (!transition.value || target.value === '') return
  if (reasonField.value && !reason.value.trim()) {
    reasonError.value = reasonErrors[reasonField.value]
    return
  }
  reasonError.value = ''
  emit('submit', target.value, reason.value.trim())
}
</script>

<template>
  <form class="form" novalidate @submit.prevent="onSubmit">
    <p class="modal__lead">{{ lead[mode] }}</p>

    <template v-if="mode === 'status'">
      <div class="field">
        <label for="status-current">Текущий статус</label>
        <input id="status-current" class="input" type="text" :value="statusLabels[current]" readonly />
      </div>

      <div class="field">
        <label for="status-target">Новый статус</label>
        <select id="status-target" v-model="target" class="input select" data-autofocus>
          <option v-for="t in transitions" :key="t.to" :value="t.to">{{ statusLabels[t.to] }}</option>
        </select>
      </div>
    </template>

    <div v-if="reasonField" class="field">
      <label for="status-reason">{{ reasonLabels[reasonField] }}</label>
      <textarea
        id="status-reason"
        v-model="reason"
        class="input"
        :data-autofocus="mode !== 'status' ? '' : undefined"
        :aria-invalid="!!reasonError"
        :aria-describedby="reasonError ? 'status-reason-error' : undefined"
      />
      <span v-if="reasonError" id="status-reason-error" class="field__error">{{ reasonError }}</span>
    </div>

    <p v-if="error" class="error-box" role="alert">{{ error }}</p>

    <div class="form__actions">
      <button type="button" class="btn btn--secondary" @click="emit('cancel')">Отмена</button>
      <button type="submit" class="btn btn--primary" :disabled="pending || !transition">{{ submitLabel[mode] }}</button>
    </div>
  </form>
</template>
