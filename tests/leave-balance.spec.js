/**
 * Leave Balance — thorough E2E + API integration spec.
 */
import { expect, test } from '@playwright/test'

const API_PATH = '/api/service_leave_management/employee-leave-balances'

test.describe.serial('Leave management — leave balance (thorough)', () => {
  let context
  let page

  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext({ storageState: '.auth/user.json' })
    page = await context.newPage()
  })

  test.afterAll(async () => {
    await context?.close()
  })

  test('list, utils, search, and detail page APIs work', async () => {
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${API_PATH}/fetch/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${API_PATH}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/leave-management/leave-balance')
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

    const firstRow = page.locator('tbody tr').first()
    if ((await firstRow.count()) > 0) {
      const detailPromise = page.waitForResponse(
        (res) => res.url().includes(`${API_PATH}/`) && res.url().includes('/detail/') && res.status() === 200
      )
      await firstRow.click()
      await detailPromise
      await expect(page).toHaveURL(/\/leave-management\/leave-balance\/\d+/)
    }
  })
})
