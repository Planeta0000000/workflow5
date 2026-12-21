// черновики форм переживают обновление страницы (sessionStorage), но не выход из аккаунта
const PREFIX = 'workflow:draft:'

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>

function defaultStore(): Store | null {
  try {
    return typeof sessionStorage === 'undefined' ? null : sessionStorage
  } catch {
    return null
  }
}

export function readDraft<T>(name: string, store: Store | null = defaultStore()): T | null {
  if (!store) return null
  try {
    const raw = store.getItem(PREFIX + name)
    return raw === null ? null : (JSON.parse(raw) as T)
  } catch {
    // повреждённый черновик просто игнорируется
    return null
  }
}

export function writeDraft(name: string, value: unknown, store: Store | null = defaultStore()) {
  if (!store) return
  try {
    store.setItem(PREFIX + name, JSON.stringify(value))
  } catch {
    // хранилище может быть недоступно или переполнено
  }
}

export function clearDraft(name: string, store: Store | null = defaultStore()) {
  try {
    store?.removeItem(PREFIX + name)
  } catch {
    // ничего страшного
  }
}

// при выходе черновики прошлого пользователя не должны достаться следующему
export function clearAllDrafts(store: Store | null = defaultStore()) {
  if (!store) return
  try {
    const keys: string[] = []
    for (let i = 0; i < store.length; i++) {
      const key = store.key(i)
      if (key?.startsWith(PREFIX)) keys.push(key)
    }
    keys.forEach((key) => store.removeItem(key))
  } catch {
    // ничего страшного
  }
}
