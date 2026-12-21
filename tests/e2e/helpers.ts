import { expect, type Page } from '@playwright/test'

// в dev-режиме страница гидратируется не сразу: клик до этого делает обычную отправку формы
export async function hydrated(page: Page) {
  await page.waitForLoadState('networkidle')
  await page.waitForFunction(() => {
    const w = window as unknown as { useNuxtApp?: () => { isHydrating: boolean } }
    return w.useNuxtApp ? !w.useNuxtApp().isHydrating : true
  })
}

export async function login(page: Page, email: string) {
  await page.goto('/login')
  await hydrated(page)
  await page.locator('#login-email').fill(email)
  await page.locator('#login-password').fill('workflow123')
  await page.getByRole('button', { name: 'Войти' }).click()
  await expect(page).toHaveURL(/\/dashboard/)
}

export async function logout(page: Page) {
  await page.getByRole('link', { name: /Профиль/ }).click()
  await page.getByRole('button', { name: 'Выйти из аккаунта' }).click()
  await expect(page).toHaveURL(/\/login/)
}

export async function fillRequestForm(page: Page, title: string) {
  await page.locator('#req-title').fill(title)
  await page.locator('#req-category').selectOption({ index: 1 })
  await page.locator('#req-description').fill('Описание проблемы для автоматической проверки сценария.')
}

// переход по адресу с ожиданием гидратации: иначе клик по кнопке до запуска приложения ничего не делает
export async function go(page: Page, url: string) {
  await page.goto(url)
  await hydrated(page)
}
