// ключ идемпотентности: один и тот же ключ у всех повторных отправок одной и той же формы
// сервер по нему понимает, что это повтор, и не создаёт дубль
export function newClientKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return `k-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
}

// ключ живёт, пока отправляется то же содержимое. Изменили текст после ошибки — это уже другая отправка, ключ новый.
// Так повтор после обрыва не создаёт дубль, а исправленный текст не склеивается со старым.
export function createSubmissionKeeper(makeKey: () => string = newClientKey) {
  let lastPayload: string | null = null
  let key: string | null = null

  return {
    keyFor(payload: unknown) {
      const serialized = JSON.stringify(payload)
      if (key === null || serialized !== lastPayload) {
        key = makeKey()
        lastPayload = serialized
      }
      return key
    },
    // успешная отправка завершает «разговор»: следующая форма получит новый ключ
    reset() {
      key = null
      lastPayload = null
    }
  }
}
