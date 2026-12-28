/**
 * Leave Balance — comprehensive E2E + API + Responsive + Dark-Mode + Guidance + Hygiene spec.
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
  openMoreActionsMenu,
  openRecordHistoryAndClose,
  syncAndCloseSession,
  verifyDarkModeOnPage,
  verifyGuideButtonOpensPanel,
} from '../helpers/leaveE2EHelpers'

const API_PATH = '/api/service_leave_management/employee-leave-balances'

test.describe.serial('Leave management — leave balance (thorough)', () => {
  let session

  test.beforeAll(async ({ browser, baseURL }, testInfo) => {
    session = await createLeaveSession(browser, baseURL, testInfo)
  })

  test.afterAll(async () => {
    await syncAndCloseSession(session)
  })

  test('list, utils, guidance, dark mode, search, modals, and detail page work', async () => {
    const { page } = session
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${API_PATH}/fetch/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${API_PATH}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/leave-management/leave-balance', { waitUntil: 'domcontentloaded' })
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)

    await assertNoHorizontalOverflow(page, 'leave-balance list')
    await verifyGuideButtonOpensPanel(page, /Leave Balance/i)
    await verifyDarkModeOnPage(page, 'leave-balance list')

    const searchInput = page.locator('input.table-search-input').first()
    if (await searchInput.isVisible().catch(() => false)) {
      const searchFetch = page.waitForResponse(
        (res) => res.url().includes(`${API_PATH}/fetch/`) && res.status() === 200
      )
      await searchInput.fill('TCL99999')
      await searchFetch
      await clearSearchCleanly(page, searchInput, API_PATH, 'fetch')
    }

    const createBtn = page.getByRole('button', { name: /Create Leave Balance|Create/i }).first()
    if (await createBtn.isVisible().catch(() => false)) {
      await createBtn.click()
      const modal = page.locator('.modal.show').last()
      await assertModalFitsViewport(page, modal, 'CreateLeaveBalanceModal')
      expect(await modal.locator('form form').count()).toBe(0)
      await assertNoDarkModeCardRegressions(modal, 'CreateLeaveBalanceModal')
      await closeModalCleanly(page, modal)
    }

    if (await openMoreActionsMenu(page)) {
      const carryBtn = page.getByRole('button', { name: /Bulk Carry Forward/i }).first()
      if (await carryBtn.isVisible().catch(() => false)) {
        await carryBtn.click()
        const modal = page.locator('.modal.show').last()
        await assertModalFitsViewport(page, modal, 'BulkCarryForwardModal')
        expect(await modal.locator('form form').count()).toBe(0)
        await closeModalCleanly(page, modal)
      }
    }

    await openModelHistoryAndClose(page, API_PATH)

    const firstRow = page.locator('tbody tr').first()
    if ((await firstRow.count()) > 0 && (await firstRow.locator('td').count()) > 1) {
      const detailPromise = page.waitForResponse(
        (res) => res.url().includes(`${API_PATH}/`) && res.url().includes('/detail/') && res.status() === 200
      )
      await firstRow.locator('td').first().click()
      await detailPromise
      await expect(page).toHaveURL(/\/leave-management\/leave-balance\/\d+/)
      const recordId = page.url().match(/\/leave-balance\/(\d+)/)?.[1]

      await assertNoHorizontalOverflow(page, 'leave-balance detail')
      await verifyGuideButtonOpensPanel(page, /Leave Balance Details/i)
      await verifyDarkModeOnPage(page, 'leave-balance detail', async () => {
        await assertNoDarkModeCardRegressions(page.locator('main, .page-content').first(), 'leave-balance detail')
      })

      if (recordId) await openRecordHistoryAndClose(page, API_PATH, recordId)

      if (await openEditModalOnDetailsIfPresent(page)) {
        const editModal = page.locator('.modal.show').last()
        await assertModalFitsViewport(page, editModal, 'EditLeaveBalanceModal')
        expect(await editModal.locator('form form').count()).toBe(0)
        await assertNoDarkModeCardRegressions(editModal, 'EditLeaveBalanceModal')
        await closeModalCleanly(page, editModal)
      }
    }
  })

  test('hygiene gate — zero page, API, or React DOM errors', async () => {
    assertHygieneGate(session)
  })
})
