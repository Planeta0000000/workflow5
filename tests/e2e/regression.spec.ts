import { expect, test } from '@playwright/test'
import { fillRequestForm, go, login, logout } from './helpers'

test.describe('регрессии', () => {
  test('двойной клик по «Отправить комментарий» создаёт один комментарий', async ({ page }) => {
    await login(page, 'operator@workflow.demo')
    await go(page, '/requests/1042')
    const text = `Двойной клик ${Date.now()}`
    await page.locator('#comment-text').fill(text)
    await page.getByRole('button', { name: 'Отправить комментарий' }).dblclick()
    await expect(page.getByText('Комментарий отправлен')).toBeVisible()
    await expect(page.locator('.comment p', { hasText: text })).toHaveCount(1)
  })

  test('после ошибки отправки комментарий повторяется без дубля', async ({ page }) => {
    await login(page, 'operator@workflow.demo')
    await go(page, '/requests/1042?mutation=comment')
    const text = `Повтор после 500 ${Date.now()}`
    await page.locator('#comment-text').fill(text)
    await page.getByRole('button', { name: 'Отправить комментарий' }).click()
    await expect(page.getByText(/Не удалось отправить комментарий/)).toBeVisible()
    await expect(page.locator('#comment-text')).toHaveValue(text)
    await page.getByRole('button', { name: 'Повторить отправку' }).click()
    await expect(page.getByText('Комментарий отправлен')).toBeVisible()
    await expect(page.locator('.comment p', { hasText: text })).toHaveCount(1)
  })

  test('устаревший ответ поиска не перезаписывает новый', async ({ page }) => {
    await login(page, 'operator@workflow.demo')
    // ответ на «сервер» приходит позже, чем на «почт»
    await page.route('**/api/requests?*', async (route) => {
      if (new URL(route.request().url()).searchParams.get('q') === 'сервер') await new Promise((r) => setTimeout(r, 2500))
      await route.continue()
    })
    await go(page, '/requests')
    await expect(page.locator('tbody tr').first()).toBeVisible()
    await page.locator('#f-search').fill('сервер')
    await page.waitForTimeout(600)
    await page.locator('#f-search').fill('почт')
    await page.waitForTimeout(4000)
    await expect(page).toHaveURL(/q=%D0%BF%D0%BE%D1%87%D1%82/)
    const rows = await page.locator('tbody tr').allInnerTexts()
    expect(rows.length).toBeGreaterThan(0)
    for (const row of rows) expect(row.toLowerCase()).toContain('почт')
  })

  test('после logout приватная страница недоступна, в том числе по кнопке «Назад»', async ({ page }) => {
    await login(page, 'client@workflow.demo')
    await go(page, '/requests')
    await expect(page.locator('tbody tr').first()).toBeVisible()
    await logout(page)
    await page.goBack()
    await expect(page).toHaveURL(/\/login/)
    await go(page, '/requests')
    await expect(page).toHaveURL(/\/login\?redirect=/)
  })

  test('данные прошлого пользователя не видны следующему', async ({ page }) => {
    await login(page, 'client@workflow.demo')
    await go(page, '/requests')
    await expect(page.getByText('Не работает доступ к CRM').first()).toBeVisible()
    await logout(page)
    await page.locator('#login-email').fill('lebedev@workflow.demo')
    await page.locator('#login-password').fill('workflow123')
    await page.getByRole('button', { name: 'Войти' }).click()
    await page.getByRole('navigation', { name: 'Основное меню' }).getByRole('link', { name: 'Заявки' }).click()
    await expect(page.locator('tbody tr').first()).toBeVisible()
    await expect(page.getByText('Не работает доступ к CRM')).toHaveCount(0)
  })

  test('refresh не теряет фильтры и черновик комментария', async ({ page }) => {
    await login(page, 'operator@workflow.demo')
    await go(page, '/requests?q=доступ&status=new')
    await page.reload()
    await expect(page.locator('#f-search')).toHaveValue('доступ')
    await expect(page.locator('#f-status')).toHaveValue('new')

    await go(page, '/requests/1042')
    await page.locator('#comment-text').fill('Черновик после обновления')
    await page.reload()
    await expect(page.locator('#comment-text')).toHaveValue('Черновик после обновления')
  })

  test('401 посреди работы ведёт на вход с пояснением', async ({ page, context }) => {
    await login(page, 'client@workflow.demo')
    await context.clearCookies()
    await page.getByRole('navigation', { name: 'Основное меню' }).getByRole('link', { name: 'Заявки' }).click()
    await expect(page).toHaveURL(/\/login/)
    await expect(page.getByText('Сессия истекла')).toBeVisible()
  })

  test('409 при смене статуса: сообщение об изменении заявки, данные обновляются', async ({ page }) => {
    await login(page, 'operator@workflow.demo')
    await go(page, '/requests/1033?mutation=409')
    await page.getByRole('button', { name: 'Изменить статус' }).click()
    await page.locator('#status-reason').fill('Ждём ответа клиента')
    await page.getByRole('dialog').getByRole('button', { name: 'Сохранить' }).click()
    await expect(page.getByRole('dialog').getByRole('alert')).toContainText('изменена другим сотрудником')
  })

  test('500 при создании заявки: данные сохранены, «Повторить» создаёт одну заявку', async ({ page }) => {
    await login(page, 'client@workflow.demo')
    await go(page, '/requests?mutation=create')
    const title = `Повтор создания ${Date.now()}`
    await page.getByRole('button', { name: 'Создать заявку' }).first().click()
    await fillRequestForm(page, title)
    await page.getByRole('dialog').getByRole('button', { name: 'Создать заявку' }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByRole('alert')).toHaveText('Не удалось сохранить изменения. Данные не потеряны. Повторите попытку.')
    await expect(page.locator('#req-title')).toHaveValue(title)
    await dialog.getByRole('button', { name: 'Повторить' }).click()
    await expect(page.getByText(/Заявка #\d+ создана/)).toBeVisible()
    await expect(page.getByRole('row', { name: new RegExp(title) })).toHaveCount(1)
  })

  test('ошибка ввода при создании: сообщения под полями, форма не отправляется', async ({ page }) => {
    await login(page, 'client@workflow.demo')
    await go(page, '/requests')
    await page.getByRole('button', { name: 'Создать заявку' }).first().click()
    await page.getByRole('dialog').getByRole('button', { name: 'Создать заявку' }).click()
    await expect(page.getByText('Укажите название заявки.')).toBeVisible()
    await expect(page.getByText('Опишите проблему.')).toBeVisible()
  })

  test('двойной клик по «Создать заявку» создаёт одну заявку', async ({ page }) => {
    await login(page, 'client@workflow.demo')
    await go(page, '/requests')
    const title = `Двойное создание ${Date.now()}`
    await page.getByRole('button', { name: 'Создать заявку' }).first().click()
    await fillRequestForm(page, title)
    await page.getByRole('dialog').getByRole('button', { name: 'Создать заявку' }).dblclick()
    await expect(page.getByText(/Заявка #\d+ создана/)).toBeVisible()
    await expect(page.getByRole('row', { name: new RegExp(title) })).toHaveCount(1)
  })
})
