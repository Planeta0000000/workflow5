import { expect, test } from '@playwright/test'
import { fillRequestForm, go, login, logout } from './helpers'

// полный сценарий: login → create request → assign → change status → comment → logout
test('оператор проходит заявку от создания до выхода', async ({ page }) => {
  const title = `E2E заявка ${Date.now()}`

  await login(page, 'operator@workflow.demo')

  // создание заявки
  await go(page, '/requests')
  await page.getByRole('button', { name: 'Создать заявку' }).first().click()
  await fillRequestForm(page, title)
  await page.getByRole('dialog').getByRole('button', { name: 'Создать заявку' }).click()
  await expect(page.getByText(/Заявка #\d+ создана/)).toBeVisible()

  // открываем созданную заявку
  await page.getByRole('row', { name: new RegExp(title) }).click()
  await expect(page.getByRole('heading', { name: title })).toBeVisible()

  // назначение исполнителя
  await page.getByRole('button', { name: 'Назначить исполнителя' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Назначить' }).click()
  await expect(page.getByText('Исполнитель назначен')).toBeVisible()
  await expect(page.getByText('Назначена').first()).toBeVisible()

  // смена статуса
  await page.getByRole('button', { name: 'Изменить статус' }).click()
  await page.locator('#status-target').selectOption({ label: 'В работе' })
  await page.getByRole('dialog').getByRole('button', { name: 'Сохранить' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Статус изменён на «В работе»' })).toBeVisible()

  // комментарий
  await page.locator('#comment-text').fill('Принято в работу, проверяю.')
  await page.getByRole('button', { name: 'Отправить комментарий' }).click()
  await expect(page.getByText('Комментарий отправлен')).toBeVisible()
  await expect(page.locator('.comment p', { hasText: 'Принято в работу, проверяю.' })).toHaveCount(1)

  // выход
  await logout(page)
})
