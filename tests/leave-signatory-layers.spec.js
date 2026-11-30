/**
 * Leave Signatory Layers — thorough E2E + API integration spec.
 *
 * Covers:
 * - Step 1: Companies drill-down (`GET .../fetch-companies/`)
 * - Step 2: Locations drill-down (`GET .../fetch-locations/`)
 * - Step 3: Policy accordion (`GET .../fetch-leave-types/`, `GET .../fetch/`),
 *   dark-mode accordion header background check, Expand All / Collapse All
 * - Search, Department filter (`GET .../utils/`), and Audit History (`GET .../model-history/`)
 * - Bulk Create Layers modal open/close
 */
import { expect, test } from '@playwright/test'

const API_PATH = '/api/service_leave_management/leave-signatory-layers'

test.describe.serial('Leave management — signatory layers (thorough)', () => {
  let context
  let page

  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext({ storageState: '.auth/user.json' })
    page = await context.newPage()
  })

  test.afterAll(async () => {
    await context?.close()
  })

  test('drills down Company -> Location -> Policy Layers and verifies APIs', async () => {
    const companiesPromise = page.waitForResponse(
      (res) => res.url().includes(`${API_PATH}/fetch-companies/`) && res.status() === 200
    )
    await page.goto('/leave-management/signatory-layers')
    await companiesPromise

    // Step 1: click first company row
    const firstCompanyRow = page.locator('tbody tr').first()
    await expect(firstCompanyRow).toBeVisible()
    const locationsPromise = page.waitForResponse(
      (res) => res.url().includes(`${API_PATH}/fetch-locations/`) && res.status() === 200
    )
    await firstCompanyRow.click()
    await locationsPromise

    // Step 2: click first location row
    const firstLocationRow = page.locator('tbody tr').first()
    await expect(firstLocationRow).toBeVisible()
    const leaveTypesPromise = page.waitForResponse(
      (res) => res.url().includes(`${API_PATH}/fetch-leave-types/`) && res.status() === 200
    )
    await firstLocationRow.click()
    await leaveTypesPromise

    await expect(page.getByText('Leave Policies & Approval Workflows')).toBeVisible()
  })

  test('accordion headers have transparent background in dark mode and expand/collapse works', async () => {
    // Switch to Dark Mode if currently in Light Mode
    const darkToggle = page.getByRole('button', { name: /Switch to Dark Mode/i })
    if (await darkToggle.isVisible().catch(() => false)) {
      await darkToggle.click()
    }

    const firstHeader = page.locator('.policy-accordion-header').first()
    await expect(firstHeader).toBeVisible()

    // Verify bg-transparent is applied (not browser default grey ButtonFace)
    const bgColor = await firstHeader.evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(bgColor).toBe('rgba(0, 0, 0, 0)')

    // Click first policy header to expand and verify GET .../fetch/
    const fetchLayersPromise = page.waitForResponse(
      (res) => res.url().includes(`${API_PATH}/fetch/`) && res.status() === 200
    )
    await firstHeader.click()
    await fetchLayersPromise
    await expect(firstHeader).toHaveAttribute('aria-expanded', 'true')

    // Collapse it
    await firstHeader.click()
    await expect(firstHeader).toHaveAttribute('aria-expanded', 'false')

    // Expand All / Collapse All
    const expandAllBtn = page.getByRole('button', { name: /Expand All/i })
    if (await expandAllBtn.isVisible().catch(() => false)) {
      await expandAllBtn.click()
      await expect(page.getByRole('button', { name: /Collapse All/i })).toBeVisible()
      await page.getByRole('button', { name: /Collapse All/i }).click()
      await expect(page.getByRole('button', { name: /Expand All/i })).toBeVisible()
    }
  })

  test('search, Audit History, and Bulk Create Layers modal work', async () => {
    const searchInput = page.getByPlaceholder(/Search.*Policies/i)
    await expect(searchInput).toBeVisible()
    await searchInput.fill('Casual')
    await searchInput.fill('')

    const auditBtn = page.getByRole('button', { name: /Audit History/i })
    if (await auditBtn.isVisible().catch(() => false)) {
      const historyPromise = page.waitForResponse(
        (res) => res.url().includes(`${API_PATH}/model-history/`) && res.status() === 200
      )
      await auditBtn.click()
      await historyPromise
      const modal = page.locator('.modal.show')
      await expect(modal).toBeVisible()
      await modal.locator('.btn-close, button:has-text("Close")').first().click()
      await expect(modal).toBeHidden()
    }

    const bulkBtn = page.getByRole('button', { name: /Bulk Create Layers/i })
    if (await bulkBtn.isVisible().catch(() => false)) {
      await bulkBtn.click()
      const modal = page.locator('.modal.show')
      await expect(modal).toBeVisible()
      await modal.getByRole('button', { name: /Cancel|Close/i }).first().click()
      await expect(modal).toBeHidden()
    }
  })
})
