/**
 * Leave Policy — thorough E2E + API integration spec.
 */
import { expect, test } from '@playwright/test'

const API_PATH = '/api/service_leave_management/leave-policies'

test.describe.serial('Leave management — leave policy (thorough)', () => {
  let context
  let page

  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext({ storageState: '.auth/user.json' })
    page = await context.newPage()
  })

  test.afterAll(async () => {
    await context?.close()
  })

  test('list, utils, search, and model history APIs work', async () => {
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${API_PATH}/fetch/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${API_PATH}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/leave-management/leave-policy')
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)

    const searchInput = page.getByPlaceholder(/Search/i).first()
    if (await searchInput.isVisible().catch(() => false)) {
      const searchFetch = page.waitForResponse(
        (res) => res.url().includes(`${API_PATH}/fetch/`) && res.status() === 200
      )
      await searchInput.fill('Casual')
      await searchFetch
      await searchInput.fill('')
    }

    const moreActionsBtn = page.getByRole('button', { name: /More Actions/i })
    if (await moreActionsBtn.isVisible().catch(() => false)) {
      await moreActionsBtn.click()
      const historyItem = page.getByText(/Audit History/i).first()
      if (await historyItem.isVisible().catch(() => false)) {
        const historyPromise = page.waitForResponse(
          (res) => res.url().includes(`${API_PATH}/model-history/`) && res.status() === 200
        )
        await historyItem.click()
        await historyPromise
        const modal = page.locator('.modal.show')
        await expect(modal).toBeVisible()
        await modal.locator('.btn-close, button:has-text("Close")').first().click()
        await expect(modal).toBeHidden()
      }
    }
  })

  test('create modal switches and detail page API work', async () => {
    const createBtn = page.getByRole('button', { name: /Create/i }).first()
    if (await createBtn.isVisible().catch(() => false)) {
      await createBtn.click()
      const modal = page.locator('.modal.show')
      await expect(modal).toBeVisible()

      // Verify RHFSwitch toggles (Is Special Leave? / Include Earned Leave?)
      const specialSwitch = modal.locator('#switch-is_special_leave')
      if (await specialSwitch.isVisible().catch(() => false)) {
        await specialSwitch.click()
        await expect(specialSwitch).toBeChecked()
        await specialSwitch.click()
        await expect(specialSwitch).not.toBeChecked()
      }

      await modal.getByRole('button', { name: /Cancel/i }).click()
      await expect(modal).toBeHidden()
    }

    // Open first row detail page if present
    const firstRow = page.locator('tbody tr').first()
    if ((await firstRow.count()) > 0) {
      const detailPromise = page.waitForResponse(
        (res) => res.url().includes(`${API_PATH}/`) && res.url().includes('/detail/') && res.status() === 200
      )
      await firstRow.click()
      await detailPromise
      await expect(page).toHaveURL(/\/leave-management\/leave-policy\/\d+/)
    }
  })
})
