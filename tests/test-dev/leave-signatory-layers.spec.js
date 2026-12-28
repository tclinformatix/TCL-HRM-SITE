/**
 * Leave Signatory Layers — comprehensive E2E + API + Responsive + Dark-Mode + Guidance + Hygiene spec.
 */
import { expect, test } from '@playwright/test'
import {
  assertHygieneGate,
  assertModalFitsViewport,
  assertNoDarkModeCardRegressions,
  assertNoHorizontalOverflow,
  closeModalCleanly,
  createLeaveSession,
  openEditModalOnDetailsIfPresent,
  openModelHistoryAndClose,
  syncAndCloseSession,
  verifyDarkModeOnPage,
  verifyGuideButtonOpensPanel,
} from '../helpers/leaveE2EHelpers'

const API_PATH = '/api/service_leave_management/leave-signatory-layers'

test.describe.serial('Leave management — signatory layers (thorough)', () => {
  let session

  test.beforeAll(async ({ browser, baseURL }, testInfo) => {
    session = await createLeaveSession(browser, baseURL, testInfo)
  })

  test.afterAll(async () => {
    await syncAndCloseSession(session)
  })

  test('drills down Company -> Location -> Policy Layers with guidance and responsiveness', async () => {
    const { page } = session
    const companiesPromise = page.waitForResponse(
      (res) => res.url().includes(`${API_PATH}/fetch-companies/`) && res.status() === 200
    )
    await page.goto('/leave-management/signatory-layers', { waitUntil: 'domcontentloaded' })
    await companiesPromise
    await assertNoHorizontalOverflow(page, 'signatory-layers companies')
    await verifyGuideButtonOpensPanel(page, /Signatory Layers/i)

    // Step 1: click first company row
    const firstCompanyRow = page.locator('tbody tr').first()
    await expect(firstCompanyRow).toBeVisible()
    const locationsPromise = page.waitForResponse(
      (res) => res.url().includes(`${API_PATH}/fetch-locations/`) && res.status() === 200
    )
    await firstCompanyRow.click()
    await locationsPromise
    await assertNoHorizontalOverflow(page, 'signatory-layers locations')

    // Step 2: click first location row
    const firstLocationRow = page.locator('tbody tr').first()
    await expect(firstLocationRow).toBeVisible()
    const leaveTypesPromise = page.waitForResponse(
      (res) => res.url().includes(`${API_PATH}/fetch-leave-types/`) && res.status() === 200
    )
    await firstLocationRow.click()
    await leaveTypesPromise

    await expect(page.getByText('Leave Policies & Approval Workflows')).toBeVisible()
    await assertNoHorizontalOverflow(page, 'signatory-layers policy accordion')
  })

  test('accordion headers work in dark mode with zero light regressions and expand/collapse works', async () => {
    const { page } = session
    const firstHeader = page.locator('.policy-accordion-header').first()
    await expect(firstHeader).toBeVisible()

    // Click first policy header to expand and verify GET .../fetch/
    const fetchLayersPromise = page.waitForResponse(
      (res) => res.url().includes(`${API_PATH}/fetch/`) && res.status() === 200
    )
    await firstHeader.click()
    await fetchLayersPromise
    await expect(firstHeader).toHaveAttribute('aria-expanded', 'true')

    await verifyDarkModeOnPage(page, 'signatory-layers accordion', async () => {
      const bgColor = await firstHeader.evaluate((el) => getComputedStyle(el).backgroundColor)
      expect(bgColor).toBe('rgba(0, 0, 0, 0)')
      await assertNoDarkModeCardRegressions(page.locator('main, .page-content').first(), 'signatory accordion')
    })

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

  test('search, Audit History, Bulk Create Layers modal, and layer detail work', async () => {
    const { page } = session
    const searchInput = page.getByPlaceholder(/Search.*Policies/i)
    await expect(searchInput).toBeVisible()
    await searchInput.fill('Casual')
    await searchInput.fill('')

    await openModelHistoryAndClose(page, API_PATH)

    const bulkBtn = page.getByRole('button', { name: /Bulk Create Layers/i })
    if (await bulkBtn.isVisible().catch(() => false)) {
      await bulkBtn.click()
      const modal = page.locator('.modal.show').last()
      await assertModalFitsViewport(page, modal, 'BulkCreateSignatoryLayersModal')
      expect(await modal.locator('form form').count()).toBe(0)
      await assertNoDarkModeCardRegressions(modal, 'BulkCreateSignatoryLayersModal')
      await closeModalCleanly(page, modal)
    }

    // Expand policy accordions until we locate a configured layer row and verify its detail route
    const headers = page.locator('.policy-accordion-header')
    const headerCount = await headers.count()
    let layerActionsBtn = null

    for (let i = 0; i < headerCount; i++) {
      const header = headers.nth(i)
      const panelId = await header.getAttribute('aria-controls')
      const isExpanded = (await header.getAttribute('aria-expanded')) === 'true'
      if (!isExpanded) {
        const fetchLayersPromise = page.waitForResponse(
          (res) => res.url().includes(`${API_PATH}/fetch/`) && res.status() === 200
        )
        await header.click()
        await fetchLayersPromise
      }
      const panel = panelId ? page.locator(`#${panelId}`) : page
      const actionsBtn = panel.locator('tbody tr button[title="Actions"]').first()
      const emptyBanner = panel.getByText('No Signatory Layers Configured')
      await expect(actionsBtn.or(emptyBanner)).toBeVisible({ timeout: 8000 })
      if (await actionsBtn.isVisible().catch(() => false)) {
        layerActionsBtn = actionsBtn
        break
      }
    }

    if (layerActionsBtn) {
      const detailPromise = page.waitForResponse(
        (res) => res.url().includes(`${API_PATH}/`) && res.url().includes('/detail/') && res.status() === 200
      )
      await layerActionsBtn.click()
      const viewDetailsItem = page
        .locator('[role="button"], a')
        .filter({ hasText: /View Details/i })
        .locator('visible=true')
        .last()
      await expect(viewDetailsItem).toBeVisible({ timeout: 5000 })
      await viewDetailsItem.click()
      await detailPromise

      await expect(page).toHaveURL(/\/leave-management\/signatory-layers\/\d+/)
      await assertNoHorizontalOverflow(page, 'signatory-layers detail')
      await expect(page.locator('[data-guide="leave-signatory-layers/detail.stats"]')).toBeVisible({
        timeout: 5000,
      })
      await verifyGuideButtonOpensPanel(page, /Signatory Layer Details/i)
      await verifyDarkModeOnPage(page, 'signatory-layers detail')

      if (await openEditModalOnDetailsIfPresent(page)) {
        const editModal = page.locator('.modal.show').last()
        await assertModalFitsViewport(page, editModal, 'EditSignatoryLayerModal')
        expect(await editModal.locator('form form').count()).toBe(0)
        await assertNoDarkModeCardRegressions(editModal, 'EditSignatoryLayerModal')
        await closeModalCleanly(page, editModal)
      }
    }
  })

  test('hygiene gate — zero page, API, or React DOM errors', async () => {
    assertHygieneGate(session)
  })
})
