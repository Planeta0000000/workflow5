// защита от гонок: результат применяется, только если запрос по-прежнему самый свежий
export function createLatestGuard() {
  let current = 0
  return {
    // начало нового запроса: все предыдущие становятся устаревшими
    next() {
      current += 1
      return current
    },
    isLatest(ticket: number) {
      return ticket === current
    },
    // выполняет запрос и возвращает undefined, если пока он шёл, начался более новый
    async run<T>(task: (ticket: number) => Promise<T>): Promise<{ stale: false; value: T } | { stale: true }> {
      const ticket = this.next()
      try {
        const value = await task(ticket)
        return ticket === current ? { stale: false, value } : { stale: true }
      } catch (error) {
        if (ticket !== current) return { stale: true }
        throw error
      }
    }
  }
}

// подпись параметров запроса: по ней видно, для каких фильтров получен ответ
export function querySignature(query: Record<string, unknown>) {
  return JSON.stringify(
    Object.keys(query)
      .filter((key) => query[key] !== undefined && query[key] !== null && query[key] !== '')
      .sort()
      .map((key) => [key, query[key]])
  )
}
