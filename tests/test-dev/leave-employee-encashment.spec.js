/**
 * Employee Encashment Management — comprehensive E2E + API + Responsive + Dark-Mode + Guidance + Hygiene spec.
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

const API_PATH = '/api/service_leave_management/leave-encashment-management'

test.describe.serial('Leave management — employee encashment (thorough)', () => {
  let session

  test.beforeAll(async ({ browser, baseURL }, testInfo) => {
    session = await createLeaveSession(browser, baseURL, testInfo)
  })

  test.afterAll(async () => {
    await syncAndCloseSession(session)
  })

  test('list, utils, guidance, dark mode, search, create modal, and detail work', async () => {
    const { page } = session
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${API_PATH}/fetch/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${API_PATH}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/leave-management/employee-encashment', { waitUntil: 'domcontentloaded' })
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)

    await assertNoHorizontalOverflow(page, 'employee-encashment list')
    await verifyGuideButtonOpensPanel(page, /Employee Encashment Management/i)
    await verifyDarkModeOnPage(page, 'employee-encashment list')

    const searchInput = page.locator('input.table-search-input').first()
    if (await searchInput.isVisible().catch(() => false)) {
      const searchFetch = page.waitForResponse(
        (res) => res.url().includes(`${API_PATH}/fetch/`) && res.status() === 200
      )
      await searchInput.fill('TCL99999')
      await searchFetch
      await clearSearchCleanly(page, searchInput, API_PATH, 'fetch')
    }

    const createBtn = page.getByRole('button', { name: /Create Encashment Request|Create/i }).first()
    if (await createBtn.isVisible().catch(() => false)) {
      await createBtn.click()
      const modal = page.locator('.modal.show').last()
      await assertModalFitsViewport(page, modal, 'CreateHREncashmentModal')
      expect(await modal.locator('form form').count()).toBe(0)
      await assertNoDarkModeCardRegressions(modal, 'CreateHREncashmentModal')
      await closeModalCleanly(page, modal)
    }

    await openModelHistoryAndClose(page, API_PATH)

    const firstRow = page.locator('tbody tr').first()
    if ((await firstRow.count()) > 0 && (await firstRow.locator('td').count()) > 1) {
      const detailPromise = page.waitForResponse(
        (res) => res.url().includes(`${API_PATH}/`) && res.url().includes('/details/') && res.status() === 200
      )
      await firstRow.locator('td').first().click()
      await detailPromise
      await expect(page).toHaveURL(/\/leave-management\/employee-encashment\/\d+/)
      const recordId = page.url().match(/\/employee-encashment\/(\d+)/)?.[1]

      await assertNoHorizontalOverflow(page, 'employee-encashment detail')
      await expect(page.locator('[data-guide="hr-encashment/detail.stats"]')).toBeVisible({
        timeout: 5000,
      })
      await verifyGuideButtonOpensPanel(page, /Employee Encashment Details/i)
      await verifyDarkModeOnPage(page, 'employee-encashment detail')

      if (recordId) await openRecordHistoryAndClose(page, API_PATH, recordId)

      if (await openEditModalOnDetailsIfPresent(page)) {
        const editModal = page.locator('.modal.show').last()
        await assertModalFitsViewport(page, editModal, 'EditHREncashmentModal')
        expect(await editModal.locator('form form').count()).toBe(0)
        await assertNoDarkModeCardRegressions(editModal, 'EditHREncashmentModal')
        expect(
          await editModal.locator('[data-guide="hr-encashment/detail.edit.field.number_of_days_requested"]').count()
        ).toBeGreaterThan(0)
        await closeModalCleanly(page, editModal)
      }
    }
  })

  test('hygiene gate — zero page, API, or React DOM errors', async () => {
    assertHygieneGate(session)
  })
})
