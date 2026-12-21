import { describe, expect, it } from 'vitest'
import { clearAllDrafts, clearDraft, readDraft, writeDraft } from '~/utils/drafts'
import { createSubmissionKeeper } from '~/utils/client-key'
import { createLatestGuard, querySignature } from '~/utils/latest'

function memoryStore() {
  const map = new Map<string, string>()
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
    key: (i: number) => [...map.keys()][i] ?? null,
    get length() {
      return map.size
    }
  }
}

describe('черновики (баг: потеря состояния после refresh)', () => {
  it('сохраняются, читаются и удаляются', () => {
    const store = memoryStore()
    writeDraft('c', 'текст', store)
    expect(readDraft('c', store)).toBe('текст')
    clearDraft('c', store)
    expect(readDraft('c', store)).toBeNull()
  })

  it('повреждённый черновик не ломает страницу', () => {
    const store = memoryStore()
    store.setItem('workflow:draft:x', '{не json')
    expect(readDraft('x', store)).toBeNull()
  })

  it('при выходе удаляются только черновики', () => {
    const store = memoryStore()
    writeDraft('a', 1, store)
    store.setItem('other', '1')
    clearAllDrafts(store)
    expect(store.getItem('other')).toBe('1')
    expect(readDraft('a', store)).toBeNull()
  })
})

describe('ключ идемпотентности (баг: двойная отправка)', () => {
  it('у повтора того же содержимого тот же ключ, у изменённого — новый', () => {
    let n = 0
    const keeper = createSubmissionKeeper(() => `key-${++n}`)
    expect(keeper.keyFor('текст')).toBe('key-1')
    expect(keeper.keyFor('текст')).toBe('key-1')
    expect(keeper.keyFor('другой текст')).toBe('key-2')
    keeper.reset()
    expect(keeper.keyFor('другой текст')).toBe('key-3')
  })
})

describe('защита от устаревших ответов (баг: поиск)', () => {
  it('ответ старого запроса отбрасывается', async () => {
    const guard = createLatestGuard()
    const slow = guard.run(() => new Promise<string>((r) => setTimeout(() => r('старый'), 30)))
    const fast = guard.run(async () => 'новый')
    expect(await fast).toEqual({ stale: false, value: 'новый' })
    expect(await slow).toEqual({ stale: true })
  })

  it('ошибка старого запроса тоже игнорируется', async () => {
    const guard = createLatestGuard()
    const old = guard.run(() => new Promise<string>((_, rej) => setTimeout(() => rej(new Error('x')), 20)))
    await guard.run(async () => 'ok')
    expect(await old).toEqual({ stale: true })
  })

  it('подпись запроса не зависит от порядка и пустых значений', () => {
    expect(querySignature({ b: 1, a: 2, c: undefined })).toBe(querySignature({ a: 2, b: 1 }))
  })
})
