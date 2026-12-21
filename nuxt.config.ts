export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  modules: ['@pinia/nuxt'],
  devtools: { enabled: false },
  runtimeConfig: {
    // строка подключения к PostgreSQL, берётся из NUXT_DATABASE_URL
    databaseUrl: ''
  },
  css: ['@fontsource-variable/montserrat', '~/assets/css/main.css'],
  typescript: { strict: true },
  app: {
    head: {
      htmlAttrs: { lang: 'ru' },
      title: 'WorkFlow',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: 'WorkFlow: поддержка, в которой ничего не теряется' }
      ],
      link: [
        {
          rel: 'icon',
          href: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 32 32%22%3E%3Crect width=%2232%22 height=%2232%22 rx=%227%22 fill=%22%236a5df6%22/%3E%3Cpath d=%22M8 17l5 5 11-12%22 stroke=%22white%22 stroke-width=%224%22 fill=%22none%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22/%3E%3C/svg%3E'
        }
      ]
    }
  }
})
