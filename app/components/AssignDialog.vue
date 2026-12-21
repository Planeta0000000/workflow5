<script setup lang="ts">
import type { UserDto } from '#shared/types/api'

const props = defineProps<{ agents: UserDto[]; pending: boolean; error: string }>()
const emit = defineEmits<{ submit: [assigneeId: number, comment: string]; cancel: [] }>()

const firstActive = computed(() => props.agents.find((a) => a.active)?.id ?? '')
const assigneeId = ref<number | ''>(firstActive.value)
const comment = ref('')
const localError = ref('')

watch(firstActive, (id) => {
  if (assigneeId.value === '') assigneeId.value = id
})

function onSubmit() {
  if (assigneeId.value === '') {
    localError.value = 'Выберите исполнителя.'
    return
  }
  localError.value = ''
  emit('submit', assigneeId.value, comment.value.trim())
}
</script>

<template>
  <form class="form" novalidate @submit.prevent="onSubmit">
    <p class="modal__lead">Выберите активного сотрудника.</p>

    <div class="field">
      <label for="assign-agent">Исполнитель</label>
      <select id="assign-agent" v-model="assigneeId" class="input select" data-autofocus>
        <option v-for="a in agents" :key="a.id" :value="a.id">
          {{ a.name }}{{ a.active ? '' : ' · деактивирован' }}
        </option>
      </select>
    </div>

    <div class="field">
      <label for="assign-comment">Комментарий</label>
      <input id="assign-comment" v-model="comment" class="input" type="text" maxlength="300" placeholder="Необязательно" />
    </div>

    <p v-if="localError || error" class="error-box" role="alert">{{ localError || error }}</p>

    <div class="form__actions">
      <button type="button" class="btn btn--secondary" @click="emit('cancel')">Отмена</button>
      <button type="submit" class="btn btn--primary" :disabled="pending">Назначить</button>
    </div>
  </form>
</template>
