<script setup lang="ts">
import type { RequestComment } from '~/types/models'

defineProps<{ comments: RequestComment[]; sending: boolean; error: string }>()
const text = defineModel<string>('text', { required: true })
const emit = defineEmits<{ submit: [] }>()
</script>

<template>
  <div>
    <p v-if="!comments.length" class="muted comment">Комментариев пока нет.</p>
    <ul v-else>
      <li v-for="c in comments" :key="c.id" class="comment">
        <div class="comment__head">{{ c.author }} · {{ formatTime(c.createdAt) }}</div>
        <p>{{ c.text }}</p>
      </li>
    </ul>

    <form class="form comment-form" @submit.prevent="emit('submit')">
      <div class="field">
        <label for="comment-text">Ваш комментарий</label>
        <textarea
          id="comment-text"
          v-model="text"
          class="input"
          placeholder="Напишите сообщение..."
          :disabled="sending"
          :aria-describedby="error ? 'comment-error' : undefined"
        />
      </div>

      <p v-if="error" id="comment-error" class="comment-error" role="alert">{{ error }}</p>

      <div class="form__actions">
        <button
          type="submit"
          class="btn"
          :class="text.trim() && !sending ? 'btn--primary' : 'btn--secondary'"
          :disabled="!text.trim() || sending"
        >
          {{ sending ? 'Отправляем...' : error ? 'Повторить отправку' : 'Отправить комментарий' }}
        </button>
      </div>

      <p v-if="sending" class="comment-status" role="status">Отправляем комментарий...</p>
    </form>
  </div>
</template>
