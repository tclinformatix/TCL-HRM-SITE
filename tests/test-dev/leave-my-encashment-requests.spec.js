/**
 * My Encashment Requests — comprehensive E2E + API + Responsive + Dark-Mode + Guidance + Hygiene spec.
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
  syncAndCloseSession,
  verifyDarkModeOnPage,
  verifyGuideButtonOpensPanel,
} from '../helpers/leaveE2EHelpers'

const API_PATH = '/api/service_leave_management/leave-encashment-requests'

test.describe.serial('Leave management — my encashment requests (thorough)', () => {
  let session

  test.beforeAll(async ({ browser, baseURL }, testInfo) => {
    session = await createLeaveSession(browser, baseURL, testInfo)
  })

  test.afterAll(async () => {
    await syncAndCloseSession(session)
  })

  test('list, utils, guidance, dark mode, create modal, and detail page work', async () => {
    const { page } = session
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${API_PATH}/fetch/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${API_PATH}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/leave-management/my-encashment-requests', { waitUntil: 'domcontentloaded' })
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)

    await assertNoHorizontalOverflow(page, 'my-encashment-requests list')
    await verifyGuideButtonOpensPanel(page, /My Encashment Requests|Encashment/i)
    await verifyDarkModeOnPage(page, 'my-encashment-requests list')

    const createBtn = page.getByRole('button', { name: /Request Encashment|Create|Apply/i }).first()
    if (await createBtn.isVisible().catch(() => false) && await createBtn.isEnabled().catch(() => false)) {
      await createBtn.click()
      const modal = page.locator('.modal.show').last()
      await assertModalFitsViewport(page, modal, 'CreateEncashmentRequestModal')
      expect(await modal.locator('form form').count()).toBe(0)
      await assertNoDarkModeCardRegressions(modal, 'CreateEncashmentRequestModal')
      await closeModalCleanly(page, modal)
    }

    const firstRow = page.locator('tbody tr').first()
    if ((await firstRow.count()) > 0 && (await firstRow.locator('td').count()) > 1) {
      const detailPromise = page.waitForResponse(
        (res) => res.url().includes(`${API_PATH}/`) && res.url().includes('/details/') && res.status() === 200
      )
      await firstRow.locator('td').first().click()
      await detailPromise
      await expect(page).toHaveURL(/\/leave-management\/my-encashment-requests\/\d+/)

      await assertNoHorizontalOverflow(page, 'my-encashment-requests detail')
      await expect(page.locator('[data-guide="employee-encashment/detail.stats"]')).toBeVisible({
        timeout: 5000,
      })
      await verifyGuideButtonOpensPanel(page, /My Encashment Request Details/i)
      await verifyDarkModeOnPage(page, 'my-encashment-requests detail')

      if (await openEditModalOnDetailsIfPresent(page)) {
        const editModal = page.locator('.modal.show').last()
        await assertModalFitsViewport(page, editModal, 'EditEncashmentRequestModal')
        expect(await editModal.locator('form form').count()).toBe(0)
        await assertNoDarkModeCardRegressions(editModal, 'EditEncashmentRequestModal')
        await closeModalCleanly(page, editModal)
      }
    }
  })

  test('hygiene gate — zero page, API, or React DOM errors', async () => {
    assertHygieneGate(session)
  })
})
