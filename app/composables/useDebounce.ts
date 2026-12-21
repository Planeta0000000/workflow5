import { onScopeDispose, readonly, ref, watch, type Ref } from 'vue'

// значение меняется не сразу, а после паузы в delay миллисекунд
export function useDebounce<T>(source: Ref<T>, delay = 400) {
  const debounced = ref(source.value) as Ref<T>
  let timer: ReturnType<typeof setTimeout> | undefined

  watch(source, (value) => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      debounced.value = value
    }, delay)
  })

  onScopeDispose(() => clearTimeout(timer))

  return readonly(debounced) as Readonly<Ref<T>>
}
