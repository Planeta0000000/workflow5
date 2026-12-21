import { effectScope, nextTick, ref } from 'vue'
import { describe, expect, it } from 'vitest'
import { useDebounce } from '~/composables/useDebounce'
import { useLatestResource } from '~/composables/useLatestResource'
import { useSubmitOnce } from '~/composables/useSubmitOnce'

const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms))

describe('useSubmitOnce: двойная отправка', () => {
  it('второй вызов во время отправки не доходит до сервера', async () => {
    const { submit, pending } = useSubmitOnce(() => 'key-1')
    let calls = 0
    const send = async () => {
      calls++
      await tick(20)
      return 'ok'
    }
    const [a, b] = await Promise.all([submit('текст', send), submit('текст', send)])
    expect(calls).toBe(1)
    expect([a.status, b.status].sort()).toEqual(['ok', 'skipped'])
    expect(pending.value).toBe(false)
  })

  it('после ошибки повтор того же текста идёт с тем же ключом', async () => {
    let n = 0
    const { submit } = useSubmitOnce(() => `key-${++n}`)
    const keys: string[] = []
    const first = await submit('текст', async (k) => {
      keys.push(k)
      throw new Error('500')
    })
    expect(first.status).toBe('error')
    await submit('текст', async (k) => void keys.push(k))
    expect(keys).toEqual(['key-1', 'key-1'])
  })

  it('после успеха следующая отправка получает новый ключ', async () => {
    let n = 0
    const { submit } = useSubmitOnce(() => `key-${++n}`)
    const keys: string[] = []
    await submit('a', async (k) => void keys.push(k))
    await submit('a', async (k) => void keys.push(k))
    expect(keys).toEqual(['key-1', 'key-2'])
  })
})

describe('useLatestResource: устаревший ответ поиска', () => {
  it('медленный ответ на старый запрос не перезаписывает новый', async () => {
    const q = ref('a')
    const scope = effectScope()
    const res = scope.run(() =>
      useLatestResource({
        query: () => ({ q: q.value }),
        fetcher: async (query) => {
          await tick(query.q === 'a' ? 60 : 5)
          return `результат ${query.q}`
        }
      })
    )!
    await nextTick()
    q.value = 'b'
    await tick(120)
    expect(res.data.value).toBe('результат b')
    expect(res.outdated.value).toBe(false)
    scope.stop()
  })

  it('ошибка сохраняется, повторная загрузка её очищает', async () => {
    let fail = true
    const scope = effectScope()
    const res = scope.run(() =>
      useLatestResource({
        query: () => ({}),
        fetcher: async () => {
          if (fail) throw new Error('500')
          return 'ok'
        }
      })
    )!
    await tick(10)
    expect(res.error.value).toBeTruthy()
    fail = false
    await res.refresh()
    expect(res.error.value).toBeNull()
    expect(res.data.value).toBe('ok')
    scope.stop()
  })
})

describe('useDebounce', () => {
  it('значение меняется после паузы', async () => {
    const scope = effectScope()
    const source = ref('')
    const debounced = scope.run(() => useDebounce(source, 20))!
    source.value = 'a'
    source.value = 'ab'
    await nextTick()
    expect(debounced.value).toBe('')
    await tick(50)
    expect(debounced.value).toBe('ab')
    scope.stop()
  })
})
