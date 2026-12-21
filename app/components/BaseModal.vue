<script setup lang="ts">
const props = defineProps<{ open: boolean; title: string }>()
const emit = defineEmits<{ close: [] }>()

const dialog = ref<HTMLElement | null>(null)
const titleId = useId()
let opener: HTMLElement | null = null

const focusable =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

watch(
  () => props.open,
  async (isOpen) => {
    if (isOpen) {
      opener = document.activeElement as HTMLElement | null
      document.body.style.overflow = 'hidden'
      await nextTick()
      const target =
        dialog.value?.querySelector<HTMLElement>('[data-autofocus]') ??
        dialog.value?.querySelector<HTMLElement>(focusable)
      target?.focus()
    } else {
      document.body.style.overflow = ''
      opener?.focus()
      opener = null
    }
  }
)

onBeforeUnmount(() => {
  document.body.style.overflow = ''
})

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    e.stopPropagation()
    emit('close')
    return
  }
  if (e.key !== 'Tab' || !dialog.value) return

  const nodes = Array.from(dialog.value.querySelectorAll<HTMLElement>(focusable))
  if (!nodes.length) return
  const first = nodes[0]!
  const last = nodes[nodes.length - 1]!

  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault()
    last.focus()
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault()
    first.focus()
  }
}
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="modal-backdrop" @click.self="emit('close')">
      <div
        ref="dialog"
        class="modal"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
        @keydown="onKeydown"
      >
        <header class="modal__head">
          <h2 :id="titleId">{{ title }}</h2>
          <button type="button" class="icon-btn" aria-label="Закрыть окно" @click="emit('close')">
            &times;
          </button>
        </header>
        <div class="modal__body">
          <slot />
        </div>
      </div>
    </div>
  </Teleport>
</template>
