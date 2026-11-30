/**
 * Employee Leave Management — thorough E2E + API integration spec.
 *
 * Uses a single shared browser context (`test.describe.serial`) so the
 * HttpOnly `hrm_refresh` cookie rotation and `sessionStorage` access token
 * stay in sync across all tests in the suite.
 *
 * Covers:
 * - List & Utils API (`GET /utils/`, `GET /fetch/`), search
 * - Model Audit History (`GET /model-history/`)
 * - Multi-select checkbox cell behavior (no accidental navigation)
 * - Create Leave Request flow (`eligible-leave-policies/`, `leave-policy-breakdown/`,
 *   `leave-request-preview/`, `RHFDatePicker`, `POST /create/`)
 * - Detail page (`detail/`, `leave-history/`, `leave-availability/`)
 * - Export Summary PDF (`download_leave_request_summary/`)
 * - Cleanup via `PATCH /:id/cancel/`
 */
import { expect, test } from '@playwright/test'
import { API, authHeaders } from './helpers/auth'

const BASE_API = `${API}/api/service_leave_management/leave-management`
const API_PATH = '/api/service_leave_management/leave-management'

test.describe.serial('Leave management — employee leave management (thorough)', () => {
  let context
  let page
  let createdLeaveId = null

  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext({ storageState: '.auth/user.json' })
    page = await context.newPage()
  })

  test.afterAll(async () => {
    if (createdLeaveId && page) {
      await page.request
        .patch(`${BASE_API}/${createdLeaveId}/cancel/`, {
          headers: await authHeaders(page),
        })
        .catch(() => {})
    }
    await context?.close()
  })

  test('list, utils, search, and audit history APIs work', async () => {
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${API_PATH}/fetch/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${API_PATH}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/leave-management/employee-leave-management')
    await expect(page.getByText('Leave Requests', { exact: false }).first()).toBeVisible()

    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)

    // Search triggers /fetch/ with search query
    const searchInput = page.getByPlaceholder(/Search By Name|Search/i).first()
    await expect(searchInput).toBeVisible()

    const searchFetch = page.waitForResponse(
      (res) =>
        res.url().includes(`${API_PATH}/fetch/`) &&
        res.url().includes('TCL99999') &&
        res.status() === 200
    )
    await searchInput.fill('TCL99999')
    await searchFetch

    // Clear search (may serve from React Query cache without a new network request)
    await searchInput.fill('')
    await expect(page.locator('tbody tr').first()).toBeVisible()

    // Feature Audit History modal
    const moreActionsBtn = page.getByRole('button', { name: /More Actions/i })
    if (await moreActionsBtn.isVisible().catch(() => false)) {
      await moreActionsBtn.click()
      const historyItem = page.getByText(/Audit History/i).first()
      if (await historyItem.isVisible().catch(() => false)) {
        const historyResPromise = page.waitForResponse(
          (res) => res.url().includes(`${API_PATH}/model-history/`) && res.request().method() === 'GET'
        )
        await historyItem.click()
        const historyRes = await historyResPromise
        expect(historyRes.status()).toBe(200)
        const dialog = page.locator('.modal.show')
        await expect(dialog).toBeVisible()
        await dialog.locator('.btn-close, button:has-text("Close")').first().click()
        await expect(dialog).toBeHidden()
      }
    }
  })

  test('checkbox cell click toggles selection without navigating to details', async () => {
    await expect(page.getByText('Leave Requests', { exact: false }).first()).toBeVisible()

    const multiSelectBtn = page.getByRole('button', { name: /Multi-Select/i })
    await expect(multiSelectBtn).toBeVisible()
    await multiSelectBtn.click()

    await expect(page.getByRole('button', { name: /Cancel Selection/i })).toBeVisible()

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

  test('create leave request, preview, detail APIs, and cancel cleanup', async () => {
    await page.getByRole('button', { name: /Create Leave Request/i }).click()

    const modal = page.locator('.modal.show')
    await expect(modal).toBeVisible()
    await expect(modal.locator('.modal-title')).toContainText('Create Leave Request')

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

    // If created, verify detail page APIs + cancel cleanup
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

      await page.goto(`/leave-management/employee-leave-management/${createdLeaveId}`)
      await Promise.all([detailPromise, historyPromise, availPromise])

      // Cancel via API to leave DB clean
      const cancelRes = await page.request.patch(`${BASE_API}/${createdLeaveId}/cancel/`, {
        headers: await authHeaders(page),
      })
      expect(cancelRes.status()).toBe(200)
      createdLeaveId = null

      await page.goto('/leave-management/employee-leave-management')
    } else if (await modal.isVisible().catch(() => false)) {
      await modal.getByRole('button', { name: /Cancel/i }).click()
      await expect(modal).toBeHidden()
    }
  })

  test('Export Summary modal downloads PDF report', async () => {
    const moreActionsBtn = page.getByRole('button', { name: /More Actions/i })
    if (await moreActionsBtn.isVisible().catch(() => false)) {
      await moreActionsBtn.click()
    }
    const exportBtn = page.getByRole('button', { name: /Export Summary/i })
    if (await exportBtn.isVisible().catch(() => false)) {
      await exportBtn.click()
      const modal = page.locator('.modal.show')
      await expect(modal).toBeVisible()

      // Pick a Specific Date so the summary export has a valid date filter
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
    }
  })
})
