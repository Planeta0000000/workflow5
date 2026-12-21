// сообщение о выходе между вкладками: вышли в одной, остальные закрывают закрытые страницы
export const SESSION_EVENT_KEY = 'workflow:session-event'

export function announceSessionEnd(kind: 'logout' | 'expired', storage: Pick<Storage, 'setItem'> | null = safeLocal()) {
  try {
    storage?.setItem(SESSION_EVENT_KEY, JSON.stringify({ kind, at: Date.now() }))
  } catch {
    // хранилище может быть недоступно
  }
}

export function isSessionEndEvent(event: { key: string | null; newValue: string | null }) {
  return event.key === SESSION_EVENT_KEY && event.newValue !== null
}

function safeLocal(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}
