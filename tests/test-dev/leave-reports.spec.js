/**
 * Leave Reports — comprehensive E2E + API + Responsive + Dark-Mode + Guidance + Hygiene spec.
 */
import { expect, test } from '@playwright/test'
import {
  assertHygieneGate,
  assertNoDarkModeCardRegressions,
  assertNoHorizontalOverflow,
  createLeaveSession,
  syncAndCloseSession,
  verifyDarkModeOnPage,
  verifyGuideButtonOpensPanel,
} from '../helpers/leaveE2EHelpers'

const API_PATH = '/api/service_leave_management/reports'

test.describe.serial('Leave management — leave reports (thorough)', () => {
  let session

  test.beforeAll(async ({ browser, baseURL }, testInfo) => {
    session = await createLeaveSession(browser, baseURL, testInfo)
  })

  test.afterAll(async () => {
    await syncAndCloseSession(session)
  })

  test('leave reports catalogue, guidance, dark mode, and preview load cleanly', async () => {
    const { page } = session
    await page.goto('/leave-management/leave-reports', { waitUntil: 'domcontentloaded' })
    await expect(page.getByText(/Leave Report|Report Catalogue/i).locator('visible=true').first()).toBeVisible({
      timeout: 15000,
    })
    await page.waitForLoadState('networkidle')

    await assertNoHorizontalOverflow(page, 'leave-reports catalogue')
    await verifyGuideButtonOpensPanel(page, /Leave Reports/i)
    await verifyDarkModeOnPage(page, 'leave-reports catalogue', async () => {
      await assertNoDarkModeCardRegressions(page.locator('main, .page-content').first(), 'leave-reports dark')
    })

    const firstCard = page.locator('.report-card').first()
    await expect(firstCard).toBeVisible({ timeout: 10000 })
    const previewPromise = page.waitForResponse(
      (res) => res.url().includes(`${API_PATH}/`) && res.url().includes('/preview/') && res.status() === 200
    )
    await firstCard.click()
    await previewPromise
    await expect(page).toHaveURL(/[?&]report=/)
    await expect(page.locator('[data-guide="leave-reports.filters"]')).toBeVisible({ timeout: 10000 })
    await expect(page.locator('[data-guide="leave-reports.preview"]')).toBeVisible({ timeout: 10000 })
    await expect(page.getByRole('button', { name: /View PDF|Download Excel/i }).first()).toBeVisible({
      timeout: 5000,
    })
    await assertNoHorizontalOverflow(page, 'leave-reports preview')

    const backBtn = page.locator('.details-header-back button, .details-header-inner button:has-text("Back")').first()
    await expect(backBtn).toBeVisible({ timeout: 5000 })
    await backBtn.click()
    await expect(firstCard).toBeVisible({ timeout: 10000 })
    await assertNoHorizontalOverflow(page, 'leave-reports catalogue return')
  })

  test('hygiene gate — zero page, API, or React DOM errors', async () => {
    assertHygieneGate(session)
  })
})
