/**
 * Leave Policy — comprehensive E2E + API + Responsive + Dark-Mode + Guidance + Hygiene spec.
 */
import { expect, test } from '@playwright/test'
import {
  assertHygieneGate,
  assertModalFitsViewport,
  assertNoDarkModeCardRegressions,
  assertNoHorizontalOverflow,
  clearSearchCleanly,
  closeModalCleanly,
  createLeaveSession,
  openEditModalOnDetailsIfPresent,
  openModelHistoryAndClose,
  openRecordHistoryAndClose,
  syncAndCloseSession,
  verifyDarkModeOnPage,
  verifyGuideButtonOpensPanel,
} from '../helpers/leaveE2EHelpers'

const API_PATH = '/api/service_leave_management/leave-policies'

test.describe.serial('Leave management — leave policy (thorough)', () => {
  let session

  test.beforeAll(async ({ browser, baseURL }, testInfo) => {
    session = await createLeaveSession(browser, baseURL, testInfo)
  })

  test.afterAll(async () => {
    await syncAndCloseSession(session)
  })

  test('list, utils, guidance, search, dark mode, and model history work', async () => {
    const { page } = session
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${API_PATH}/fetch/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${API_PATH}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/leave-management/leave-policy', { waitUntil: 'domcontentloaded' })
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)

    await assertNoHorizontalOverflow(page, 'leave-policy list')
    await verifyGuideButtonOpensPanel(page, /Leave Policy/i)
    await verifyDarkModeOnPage(page, 'leave-policy list')

    const searchInput = page.locator('input.table-search-input').first()
    if (await searchInput.isVisible().catch(() => false)) {
      const searchFetch = page.waitForResponse(
        (res) => res.url().includes(`${API_PATH}/fetch/`) && res.status() === 200
      )
      await searchInput.fill('Casual')
      await searchFetch
      await clearSearchCleanly(page, searchInput, API_PATH, 'fetch')
    }

    await openModelHistoryAndClose(page, API_PATH)
  })

  test('create modal, detail page, guidance, dark mode, and edit modal work', async () => {
    const { page } = session
    const createBtn = page.getByRole('button', { name: /Create/i }).first()
    if (await createBtn.isVisible().catch(() => false)) {
      await createBtn.click()
      const modal = page.locator('.modal.show').last()
      await assertModalFitsViewport(page, modal, 'CreateLeavePolicyModal')
      expect(await modal.locator('form form').count()).toBe(0)
      await assertNoDarkModeCardRegressions(modal, 'CreateLeavePolicyModal')

      const specialSwitch = modal.locator('#switch-is_special_leave')
      if (await specialSwitch.isVisible().catch(() => false)) {
        await specialSwitch.click()
        await expect(specialSwitch).toBeChecked()
        await specialSwitch.click()
        await expect(specialSwitch).not.toBeChecked()
      }

      await closeModalCleanly(page, modal)
    }

    const firstRow = page.locator('tbody tr').first()
    if ((await firstRow.count()) > 0 && (await firstRow.locator('td').count()) > 1) {
      const detailPromise = page.waitForResponse(
        (res) => res.url().includes(`${API_PATH}/`) && res.url().includes('/detail/') && res.status() === 200
      )
      const rowLink = firstRow.locator('a[href*="/leave-policy/"]').first()
      if (await rowLink.isVisible().catch(() => false)) {
        await rowLink.click()
      } else {
        await firstRow.locator('td').first().click()
      }
      await detailPromise
      await expect(page).toHaveURL(/\/leave-management\/leave-policy\/\d+/)
      const recordId = page.url().match(/\/leave-policy\/(\d+)/)?.[1]

      await assertNoHorizontalOverflow(page, 'leave-policy detail')
      await expect(page.locator('[data-guide="leave-policy/detail.stats"]')).toBeVisible({ timeout: 5000 })
      await verifyGuideButtonOpensPanel(page, /Leave Policy Details/i)
      await verifyDarkModeOnPage(page, 'leave-policy detail')

      if (recordId) await openRecordHistoryAndClose(page, API_PATH, recordId)

      if (await openEditModalOnDetailsIfPresent(page)) {
        const editModal = page.locator('.modal.show').last()
        await assertModalFitsViewport(page, editModal, 'EditLeavePolicyModal')
        expect(await editModal.locator('form form').count()).toBe(0)
        await assertNoDarkModeCardRegressions(editModal, 'EditLeavePolicyModal')
        expect(
          await editModal.locator('[data-guide="leave-policy/detail.edit.field.leave_type"]').count()
        ).toBeGreaterThan(0)
        await closeModalCleanly(page, editModal)
      }
    }
  })

  test('hygiene gate — zero page, API, or React DOM errors', async () => {
    assertHygieneGate(session)
  })
})
