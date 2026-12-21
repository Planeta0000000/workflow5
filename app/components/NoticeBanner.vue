<script setup lang="ts">
import { useRequestUiStore } from '~/stores/requestUi'

const ui = useRequestUiStore()
const { notice } = storeToRefs(ui)
const mutations = useRequestMutations()

function onAction() {
  if (notice.value?.action === 'undo') mutations.undo()
  else if (notice.value?.action === 'refresh') mutations.refresh()
  else if (notice.value?.action === 'retry') mutations.retryFailed()
}
</script>

<template>
  <div
    v-if="notice"
    class="notice-banner"
    :class="`notice-banner--${notice.kind}`"
    :role="notice.kind === 'error' ? 'alert' : 'status'"
  >
    <p v-if="notice.title" class="notice-banner__title">{{ notice.title }}</p>
    <p :class="notice.title ? 'notice-banner__text' : 'notice-banner__title'">{{ notice.text }}</p>
    <button v-if="notice.action" type="button" class="btn btn--secondary btn--sm" @click="onAction">
      {{ notice.actionLabel }}
    </button>
  </div>
</template>
