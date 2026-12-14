/**
 * Payroll Disbursement — choosing the cheque pages a batch is written on.
 *
 * One cheque for the batch opens on the book's next free page; one cheque per employee
 * opens on the next N pages, must stay at exactly N, and Review lists who gets which.
 *
 * Read-only: the window is walked to Review and cancelled. Nothing is disbursed.
 * Uses run `E2E_CHEQUE_RUN` of `E2E_CHEQUE_COMPANY` when both are set; otherwise the first
 * approved run with somebody left to pay, and skips when there is none.
 */
import { expect, test } from './helpers/session'
import { API, authHeaders } from './helpers/auth'

/** The first approved run with somebody still to pay, or null. */
const findPayableRun = async (page) => {
  const headers = await authHeaders(page)
  const utils = await (await page.request.get(
    `${API}/api/service_payroll/payroll/disbursement/utils/?static=true`, { headers })).json()
  for (const company of utils?.companies || []) {
    const runs = await (await page.request.get(
      `${API}/api/service_payroll/payroll/disbursement/runs/?company_id=${company.id}`,
      { headers })).json()
    const run = (runs?.results || []).find((r) => parseFloat(r.outstanding_total) > 0)
    if (run) return { runId: run.id, companyId: company.id }
  }
  return null
}

const disburseModal = (page) =>
  page.locator('.modal.show .modal-content').filter({ hasText: 'Disburse Payroll' })

/** The dropdown control that follows a field label. */
const control = (scope, label) => scope.locator('label', { hasText: label }).first()
  .locator('xpath=following::div[contains(@class,"form-control")][1]')

/** Click with retries — AppModal ignores a second submit within 400ms of the first. */
const continueUntil = async (modal, visible) => {
  await expect(async () => {
    await modal.getByRole('button', { name: 'Continue' }).click()
    await expect(visible).toBeVisible({ timeout: 1000 })
  }).toPass({ timeout: 10000 })
}

test('cheque pages: next page for one cheque, exactly N for one each', async ({ page }) => {
  await page.goto('/payroll/payroll-disbursement')
  const pinned = process.env.E2E_CHEQUE_RUN && process.env.E2E_CHEQUE_COMPANY
  const target = pinned
    ? { runId: process.env.E2E_CHEQUE_RUN, companyId: process.env.E2E_CHEQUE_COMPANY }
    : await findPayableRun(page)
  test.skip(!target, 'No approved run with somebody left to pay')
  const RUN = target.runId
  await page.goto(`/payroll/payroll-disbursement/${RUN}?company_id=${target.companyId}`)
  const disburse = page.getByRole('button', { name: /^Disburse$/ }).first()
  await expect(disburse).toBeVisible()
  test.skip(await disburse.isDisabled(), `Run ${RUN} has nobody left to pay`)
  await disburse.click()

  const modal = disburseModal(page)
  await expect(modal).toBeVisible()

  // Employees — a batch of two, so a per-employee run needs two pages.
  await modal.getByRole('button', { name: 'Deselect all' }).click()
  await modal.getByRole('button', { name: /^Everyone/ }).click()
  const boxes = modal.locator('tbody input[type="checkbox"]:not([disabled])')
  test.skip((await boxes.count()) < 2, 'Fewer than two payable employees')
  await boxes.nth(0).check()
  await boxes.nth(1).check()
  await expect(modal.getByText(/^2$/).first()).toBeVisible()

  // → Amounts → Payment
  await continueUntil(modal, modal.getByText('Pay now'))
  await continueUntil(modal, modal.getByText('Bank Advice', { exact: true }))

  // Payment Method → Cheque
  await control(modal, /^Payment Method/).click()
  await page.getByText('Cheque', { exact: true }).last().click()

  // Cheque Book → the first one offered. Its free pages are what the picker shows.
  const leavesResponse = page.waitForResponse((r) => r.url().includes('/erp-cheque-leaves/'))
  await control(modal, /^Cheque Book/).click()
  const books = page.getByText(/leaves? left/)
  const offered = await books.first().waitFor({ timeout: 15000 }).then(() => true, () => false)
  test.skip(!offered, 'No cheque book with free leaves')
  await books.first().click()
  const leaves = (await (await leavesResponse).json())?.leaves || []
  test.skip(leaves.length < 3, 'The first cheque book has fewer than three free pages')
  const [first, second, third] = leaves.map((leaf) => leaf.cheque_page_number)

  // One cheque for the batch: opens on the next free page.
  await expect(control(modal, /^Cheque Page\s*\*?$/)).toContainText(first)

  // One cheque per employee: the next two pages, exactly two.
  await control(modal, /^Cheque Scope/).click()
  await page.getByText('One cheque per employee', { exact: true }).last().click()
  const pages = control(modal, /^Cheque Pages/)
  await expect(modal.getByText(/2 of 2 page\(s\) selected/)).toBeVisible()
  await expect(pages).toContainText(first)
  await expect(pages).toContainText(second)

  // Swap the second page for the third: one short is refused, then back to two.
  await pages.click()
  // Menu options are buttons named by their page number.
  await page.getByRole('button', { name: second, exact: true }).click()
  await expect(modal.getByText(/Select exactly 2 cheque page\(s\) — 1 selected/)).toBeVisible()
  await page.getByRole('button', { name: third, exact: true }).click()
  await expect(modal.getByText(/2 of 2 page\(s\) selected/)).toBeVisible()
  // Close the menu (Escape would close the whole window).
  await modal.locator('.modal-title').click()

  // → Exceptions (none) → Review: who is paid on which page.
  await continueUntil(modal, modal.getByText('No exceptions.'))
  await continueUntil(modal, modal.getByText('Cheque pages', { exact: true }))
  const table = modal.getByText('Cheque pages', { exact: true }).locator('xpath=following::table[1]')
  await expect(table.locator('tr')).toHaveCount(2)
  await expect(table).toContainText(first)
  await expect(table).toContainText(third)
  await expect(table).not.toContainText(second)

  await modal.getByRole('button', { name: 'Cancel' }).click()
})
