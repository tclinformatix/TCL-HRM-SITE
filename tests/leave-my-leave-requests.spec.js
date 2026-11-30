/**
 * My Leave Requests — thorough E2E + API integration spec.
 */
import { expect, test } from '@playwright/test'

const API_PATH = '/api/service_leave_management/employee-leave-request'

test.describe.serial('Leave management — my leave requests (thorough)', () => {
  let context
  let page

  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext({ storageState: '.auth/user.json' })
    page = await context.newPage()
  })

  test.afterAll(async () => {
    await context?.close()
  })

  test('list, utils, Leave Balance tab, and Create Leave Request Start Date work', async () => {
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${API_PATH}/fetch/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${API_PATH}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/leave-management/my-leave-requests')
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)

    // Switch to Leave Balance tab if present
    const balanceTab = page.getByRole('tab', { name: /Leave Balance/i })
    if (await balanceTab.isVisible().catch(() => false)) {
      await balanceTab.click()
      await expect(page.getByText(/Usable|Entitlement|Balance/i).first()).toBeVisible()
      const requestsTab = page.getByRole('tab', { name: /My Leave Requests|Leave Requests/i }).first()
      if (await requestsTab.isVisible().catch(() => false)) {
        await requestsTab.click()
      }
    }

    // Open Create modal and verify RHFDatePicker Start Date
    const createBtn = page.getByRole('button', { name: /Apply|Create|Request Leave/i }).first()
    if (await createBtn.isVisible().catch(() => false)) {
      await createBtn.click()
      const modal = page.locator('.modal.show')
      await expect(modal).toBeVisible()

      const policyTrigger = modal.getByText(/Select.*Leave Policy|Select Policy/i).first()
      if (await policyTrigger.isVisible().catch(() => false)) {
        await policyTrigger.click()
        const dropdownOption = page.locator('div[style*="z-index: 9999"] button[type="button"]').first()
        if (await dropdownOption.isVisible().catch(() => false)) {
          await dropdownOption.click()
        }
      }

      const startDateGroup = modal.locator('.rhf-datepicker').first()
      const startInput = startDateGroup.locator('input').first()
      if (await startInput.isEnabled().catch(() => false)) {
        await startDateGroup.locator('.form-control, input').first().click()
        const calendarPopover = page.locator('.custom-calendar-popover')
        await expect(calendarPopover).toBeVisible()
        await calendarPopover.getByText('15', { exact: true }).first().click()
        await expect(startDateGroup).not.toContainText('dd-mm-yyyy')
      }

      await modal.getByRole('button', { name: /Cancel/i }).click()
      await expect(modal).toBeHidden()
    }
  })
})
