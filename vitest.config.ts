import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const r = (path: string) => fileURLToPath(new URL(path, import.meta.url))

// unit и integration тесты работают без запуска Nuxt: проверяется код приложения, а не фреймворк
export default defineConfig({
  resolve: {
    alias: {
      '~': r('./app'),
      '#shared': r('./shared')
    }
  },
  define: {
    'import.meta.client': 'true',
    'import.meta.server': 'false',
    'import.meta.dev': 'false'
  },
  test: {
    environment: 'happy-dom',
    include: ['tests/unit/**/*.test.ts', 'tests/integration/**/*.test.ts'],
    setupFiles: ['tests/helpers/setup.ts'],
    restoreMocks: true
  }
})
