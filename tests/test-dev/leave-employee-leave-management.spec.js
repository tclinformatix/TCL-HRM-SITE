/**
 * Employee Leave Management — comprehensive E2E + API + Responsive + Dark-Mode + Guidance + Hygiene spec.
 */
import { expect, test } from '@playwright/test'
import { API, authHeaders } from '../helpers/auth'
import {
  assertHygieneGate,
  assertModalFitsViewport,
  assertNoDarkModeCardRegressions,
  assertNoHorizontalOverflow,
  clearSearchCleanly,
  closeModalCleanly,
  closeMoreActionsIfOpen,
  createLeaveSession,
  openEditModalOnDetailsIfPresent,
  openModelHistoryAndClose,
  openMoreActionsMenu,
  openRecordHistoryAndClose,
  syncAndCloseSession,
  verifyDarkModeOnPage,
  verifyGuideButtonOpensPanel,
} from '../helpers/leaveE2EHelpers'

const BASE_API = `${API}/api/service_leave_management/leave-management`
const API_PATH = '/api/service_leave_management/leave-management'

test.describe.serial('Leave management — employee leave management (thorough)', () => {
  let session
  let createdLeaveId = null

  test.beforeAll(async ({ browser, baseURL }, testInfo) => {
    session = await createLeaveSession(browser, baseURL, testInfo)
  })

  test.afterAll(async () => {
    if (createdLeaveId && session?.page) {
      await session.page.request
        .patch(`${BASE_API}/${createdLeaveId}/cancel/`, {
          headers: await authHeaders(session.page),
        })
        .catch(() => {})
    }
    await syncAndCloseSession(session)
  })

  test('list, utils, guidance, dark mode, search, and audit history APIs work', async () => {
    const { page } = session
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${API_PATH}/fetch/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${API_PATH}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/leave-management/employee-leave-management', { waitUntil: 'domcontentloaded' })
    await expect(page.getByText('Leave Requests', { exact: false }).locator('visible=true').first()).toBeVisible()

    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)

    await assertNoHorizontalOverflow(page, 'employee-leave-management list')
    await verifyGuideButtonOpensPanel(page, /Employee Leave Management/i)
    await verifyDarkModeOnPage(page, 'employee-leave-management list')

    const searchInput = page.locator('input.table-search-input').first()
    await expect(searchInput).toBeVisible()

    const searchFetch = page.waitForResponse(
      (res) =>
        res.url().includes(`${API_PATH}/fetch/`) &&
        res.url().includes('TCL99999') &&
        res.status() === 200
    )
    await searchInput.fill('TCL99999')
    await searchFetch

    await clearSearchCleanly(page, searchInput, API_PATH, 'fetch')
    await expect(page.locator('tbody tr').first()).toBeVisible()

    await openModelHistoryAndClose(page, API_PATH)
    await closeMoreActionsIfOpen(page)
  })

  test('checkbox cell click toggles selection without navigating to details', async () => {
    const { page } = session
    await expect(page.getByText('Leave Requests', { exact: false }).locator('visible=true').first()).toBeVisible()

    const multiSelectBtn = page.getByRole('button', { name: /Multi-Select/i })
    await expect(multiSelectBtn).toBeVisible()
    await multiSelectBtn.click()

    await expect(page.getByRole('button', { name: /Cancel Selection/i })).toBeVisible()
    await assertNoHorizontalOverflow(page, 'employee-leave-management multi-select')

    const firstCheckboxRow = page
      .locator('tbody tr')
      .filter({ has: page.locator('td:first-child input[type="checkbox"]') })
      .first()

    if ((await firstCheckboxRow.count()) > 0) {
      const firstCell = firstCheckboxRow.locator('td').first()
      const checkbox = firstCell.locator('input[type="checkbox"]')

      await firstCell.click({ position: { x: 4, y: 4 } })
      await expect(checkbox).toBeChecked()
      await expect(page).toHaveURL(/\/leave-management\/employee-leave-management/)
      await expect(page.getByText(/1 request selected/i)).toBeVisible()

      await firstCell.click({ position: { x: 4, y: 4 } })
      await expect(checkbox).not.toBeChecked()
    }

    const ineligibleCell = page
      .locator('tbody tr td:first-child')
      .filter({ hasText: '—' })
      .first()

    if ((await ineligibleCell.count()) > 0) {
      await ineligibleCell.click()
      await expect(page).toHaveURL(/\/leave-management\/employee-leave-management/)
    }

    await page.getByRole('button', { name: /Cancel Selection/i }).click()
    await expect(page.getByRole('button', { name: /Multi-Select/i })).toBeVisible()
  })

  test('create leave request, preview, detail APIs, dark mode, and cancel cleanup', async () => {
    const { page } = session
    await page.getByRole('button', { name: /Create Leave Request|^Create$/i }).first().click()
    const modal = page.locator('.modal.show').last()
    await assertModalFitsViewport(page, modal, 'CreateLeaveModal')
    await expect(modal.locator('.modal-title')).toContainText('Create Leave Request')
    expect(await modal.locator('form form').count()).toBe(0)
    await assertNoDarkModeCardRegressions(modal, 'CreateLeaveModal')

    const dropdownOption = page.locator('div[style*="z-index: 9999"] button[type="button"]').first()

    // Select Employee -> triggers eligible-leave-policies/
    const employeeTrigger = modal.getByText(/Search & Select Employee/i)
    await expect(employeeTrigger).toBeVisible()
    const eligiblePoliciesPromise = page.waitForResponse(
      (res) => res.url().includes('/eligible-leave-policies/') && res.status() === 200
    )
    await employeeTrigger.click()
    await expect(dropdownOption).toBeVisible()
    await dropdownOption.click()
    await eligiblePoliciesPromise

    // Select Eligible Leave Policy -> triggers leave-policy-breakdown/
    const policyTrigger = modal.getByText(/Select Eligible Leave Policy/i)
    await expect(policyTrigger).toBeVisible()
    const breakdownPromise = page.waitForResponse(
      (res) => res.url().includes('/leave-policy-breakdown/') && res.status() === 200
    )
    await policyTrigger.click()
    await expect(dropdownOption).toBeVisible()
    await dropdownOption.click()
    await breakdownPromise

    // Pick Start Date & End Date -> triggers leave-request-preview/
    const startDateGroup = modal.locator('.rhf-datepicker').nth(0)
    const endDateGroup = modal.locator('.rhf-datepicker').nth(1)
    await expect(startDateGroup.locator('input').first()).toBeEnabled({ timeout: 15000 })

    await startDateGroup.locator('.form-control, input').first().click()
    const calendarPopover = page.locator('.custom-calendar-popover')
    await expect(calendarPopover).toBeVisible()
    await calendarPopover.getByText('18', { exact: true }).first().click()
    await expect(startDateGroup).not.toContainText('dd-mm-yyyy')

    const previewPromise = page.waitForResponse(
      (res) => res.url().includes('/leave-request-preview/') && res.status() === 200
    )
    await endDateGroup.locator('.form-control, input').first().click()
    await expect(calendarPopover).toBeVisible()
    await calendarPopover.getByText('18', { exact: true }).first().click()
    await expect(endDateGroup).not.toContainText('dd-mm-yyyy')
    await previewPromise

    // Verify preview card dark mode parity
    await assertNoDarkModeCardRegressions(modal, 'CreateLeaveModal preview')

    // Fill reason and submit if enabled
    await modal.locator('textarea').fill('E2E Playwright verification leave request')
    const submitBtn = modal.locator('.modal-footer button[type="submit"]')
    if (await submitBtn.isEnabled()) {
      const createPromise = page.waitForResponse(
        (res) => res.url().includes(`${API_PATH}/create/`) && res.request().method() === 'POST'
      )
      await submitBtn.click()
      const createRes = await createPromise
      if (createRes.status() === 200 || createRes.status() === 201) {
        const body = await createRes.json().catch(() => ({}))
        createdLeaveId = body?.id || body?.data?.id || null
      }
    }

    // Check details page (created record, or first existing row)
    let inspectedDetail = false
    if (createdLeaveId) {
      const detailPromise = page.waitForResponse(
        (res) => res.url().includes(`${API_PATH}/${createdLeaveId}/detail/`) && res.status() === 200
      )
      const historyPromise = page.waitForResponse(
        (res) => res.url().includes(`${API_PATH}/${createdLeaveId}/leave-history/`) && res.status() === 200
      )
      const availPromise = page.waitForResponse(
        (res) => res.url().includes(`${API_PATH}/${createdLeaveId}/leave-availability/`) && res.status() === 200
      )

      await page.goto(`/leave-management/employee-leave-management/${createdLeaveId}`, {
        waitUntil: 'domcontentloaded',
      })
      await Promise.all([detailPromise, historyPromise, availPromise])
      inspectedDetail = true
    } else {
      if (await modal.isVisible().catch(() => false)) {
        await closeModalCleanly(page, modal)
      }
      const firstRow = page.locator('tbody tr').first()
      if ((await firstRow.count()) > 0 && (await firstRow.locator('td').count()) > 1) {
        const detailPromise = page.waitForResponse(
          (res) => res.url().includes(`${API_PATH}/`) && res.url().includes('/detail/') && res.status() === 200
        )
        await firstRow.locator('td').nth(1).click()
        await detailPromise
        inspectedDetail = true
      }
    }

    if (inspectedDetail) {
      await assertNoHorizontalOverflow(page, 'employee-leave-management detail')
      await verifyGuideButtonOpensPanel(page, /Leave Request/i)
      await verifyDarkModeOnPage(page, 'employee-leave-management detail', async () => {
        await assertNoDarkModeCardRegressions(
          page.locator('main, .page-content').first(),
          'employee-leave-management detail'
        )
      })

      const recordId = page.url().match(/\/employee-leave-management\/(\d+)/)?.[1]
      if (recordId) await openRecordHistoryAndClose(page, API_PATH, recordId)

      if (await openEditModalOnDetailsIfPresent(page)) {
        const editModal = page.locator('.modal.show').last()
        await assertModalFitsViewport(page, editModal, 'EditLeaveModal')
        expect(await editModal.locator('form form').count()).toBe(0)
        await assertNoDarkModeCardRegressions(editModal, 'EditLeaveModal')
        await closeModalCleanly(page, editModal)
      }

      if (createdLeaveId) {
        const cancelRes = await page.request.patch(`${BASE_API}/${createdLeaveId}/cancel/`, {
          headers: await authHeaders(page),
        })
        expect(cancelRes.status()).toBe(200)
        createdLeaveId = null
      }

      const backFetch = page.waitForResponse(
        (res) => res.url().includes(`${API_PATH}/fetch/`) && res.status() === 200
      )
      await page.goto('/leave-management/employee-leave-management', { waitUntil: 'domcontentloaded' })
      await backFetch
    }
  })

  test('Export Summary modal downloads PDF report and fits viewport', async () => {
    const { page } = session
    await openMoreActionsMenu(page)
    const exportBtn = page.getByRole('button', { name: /Export Summary/i })
    if (await exportBtn.isVisible().catch(() => false)) {
      await exportBtn.click()
      const modal = page.locator('.modal.show').last()
      await assertModalFitsViewport(page, modal, 'ExportLeaveSummaryModal')
      expect(await modal.locator('form form').count()).toBe(0)

      const specificDateGroup = modal.locator('.rhf-datepicker').first()
      await specificDateGroup.locator('.form-control, input').first().click()
      const calendarPopover = page.locator('.custom-calendar-popover')
      await expect(calendarPopover).toBeVisible()
      await calendarPopover.getByText('15', { exact: true }).first().click()
      await expect(specificDateGroup).not.toContainText('dd-mm-yyyy')

      const summaryBtn = modal.getByRole('button', { name: /Download Summary PDF/i })
      await expect(summaryBtn).toBeEnabled()
      const pdfPromise = page.waitForResponse(
        (res) => res.url().includes('/download_leave_request_summary/') && res.status() === 200
      )
      await summaryBtn.click()
      await pdfPromise
      await closeModalCleanly(page, modal)
    }
    await closeMoreActionsIfOpen(page)
  })

  test('hygiene gate — zero page, API, or React DOM errors', async () => {
    assertHygieneGate(session)
  })
})
