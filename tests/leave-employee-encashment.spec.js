/**
 * Employee Encashment Management — thorough E2E + API integration spec.
 */
import { expect, test } from '@playwright/test'

const API_PATH = '/api/service_leave_management/leave-encashment-management'

test.describe.serial('Leave management — employee encashment (thorough)', () => {
  let context
  let page

  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext({ storageState: '.auth/user.json' })
    page = await context.newPage()
  })

  test.afterAll(async () => {
    await context?.close()
  })

  test('list, utils, search, and create modal APIs work', async () => {
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${API_PATH}/fetch/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${API_PATH}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/leave-management/employee-encashment')
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)

    const searchInput = page.getByPlaceholder(/Search/i).first()
    if (await searchInput.isVisible().catch(() => false)) {
      const searchFetch = page.waitForResponse(
        (res) => res.url().includes(`${API_PATH}/fetch/`) && res.status() === 200
      )
      await searchInput.fill('TCL99999')
      await searchFetch
      await searchInput.fill('')
    }

    const createBtn = page.getByRole('button', { name: /Create/i }).first()
    if (await createBtn.isVisible().catch(() => false)) {
      await createBtn.click()
      const modal = page.locator('.modal.show')
      await expect(modal).toBeVisible()
      await modal.getByRole('button', { name: /Cancel|Close/i }).first().click()
      await expect(modal).toBeHidden()
    }
  })
})
