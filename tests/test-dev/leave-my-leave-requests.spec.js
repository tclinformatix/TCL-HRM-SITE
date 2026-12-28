/**
 * My Leave Requests — comprehensive E2E + API + Responsive + Dark-Mode + Guidance + Hygiene spec.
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
  openRecordHistoryAndClose,
  syncAndCloseSession,
  verifyDarkModeOnPage,
  verifyGuideButtonOpensPanel,
} from '../helpers/leaveE2EHelpers'

const API_PATH = '/api/service_leave_management/employee-leave-request'

test.describe.serial('Leave management — my leave requests (thorough)', () => {
  let session

  test.beforeAll(async ({ browser, baseURL }, testInfo) => {
    session = await createLeaveSession(browser, baseURL, testInfo)
  })

  test.afterAll(async () => {
    await syncAndCloseSession(session)
  })

  test('list, utils, guidance, Leave Balance tab, dark mode, and Create modal work', async () => {
    const { page } = session
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${API_PATH}/fetch/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${API_PATH}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/leave-management/my-leave-requests', { waitUntil: 'domcontentloaded' })
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)

    await assertNoHorizontalOverflow(page, 'my-leave-requests list')
    await verifyGuideButtonOpensPanel(page, /My Leave Requests/i)
    await verifyDarkModeOnPage(page, 'my-leave-requests list')

    // Switch to Leave Balance tab if present and verify dark-mode classes & responsiveness
    const balanceTab = page.getByRole('tab', { name: /Leave Balance/i })
    if (await balanceTab.isVisible().catch(() => false)) {
      await balanceTab.click()
      await expect(page.getByText(/Usable|Entitlement|Balance/i).first()).toBeVisible()
      await assertNoHorizontalOverflow(page, 'my-leave-requests balance tab')
      await verifyDarkModeOnPage(page, 'my-leave-requests balance tab', async () => {
        await assertNoDarkModeCardRegressions(page.locator('.tab-pane.active').first(), 'LeaveBalanceTab')
      })

      const requestsTab = page.getByRole('tab', { name: /My Leave Requests|Leave Requests/i }).first()
      if (await requestsTab.isVisible().catch(() => false)) {
        await requestsTab.click()
      }
    }

    // Open Create modal and verify RHFDatePicker Start Date + dark-mode parity
    const createBtn = page.getByRole('button', { name: /Apply|Create|Request Leave/i }).first()
    if (await createBtn.isVisible().catch(() => false)) {
      await createBtn.click()
      const modal = page.locator('.modal.show').last()
      await assertModalFitsViewport(page, modal, 'CreateLeaveRequestModal')
      expect(await modal.locator('form form').count()).toBe(0)
      await assertNoDarkModeCardRegressions(modal, 'CreateLeaveRequestModal')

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

      await closeModalCleanly(page, modal)
    }

    // Detail page + guidance + dark mode + record history + edit modal (if a row exists)
    const firstRow = page.locator('tbody tr').first()
    if ((await firstRow.count()) > 0 && (await firstRow.locator('td').count()) > 1) {
      const detailPromise = page.waitForResponse(
        (res) => res.url().includes(`${API_PATH}/`) && res.url().includes('/detail/') && res.status() === 200
      )
      await firstRow.locator('td').first().click()
      await detailPromise
      await expect(page).toHaveURL(/\/leave-management\/my-leave-requests\/\d+/)
      const recordId = page.url().match(/\/my-leave-requests\/(\d+)/)?.[1]

      await assertNoHorizontalOverflow(page, 'my-leave-requests detail')
      await verifyGuideButtonOpensPanel(page, /My Leave Request|Leave Request/i)
      await verifyDarkModeOnPage(page, 'my-leave-requests detail', async () => {
        await assertNoDarkModeCardRegressions(page.locator('main, .page-content').first(), 'my-leave-requests detail')
      })

      if (recordId) await openRecordHistoryAndClose(page, API_PATH, recordId)

      if (await openEditModalOnDetailsIfPresent(page)) {
        const editModal = page.locator('.modal.show').last()
        await assertModalFitsViewport(page, editModal, 'EditLeaveRequestModal')
        expect(await editModal.locator('form form').count()).toBe(0)
        await assertNoDarkModeCardRegressions(editModal, 'EditLeaveRequestModal')
        await closeModalCleanly(page, editModal)
      }
    }
  })

  test('hygiene gate — zero page, API, or React DOM errors', async () => {
    assertHygieneGate(session)
  })
})
