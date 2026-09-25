/**
 * Payroll Disbursement — the queue, the run workspace, part-payment validation and the
 * redirects that replaced the old in-page disbursement modal.
 *
 * Runs against the dev server with the saved session in `.auth/user.json` (a user who can
 * view and pay payroll — `payroll-disbursement` or `payroll-run-management` mark-as-pay).
 * Needs `npm i -D @playwright/test`; it is not a dependency of this repo yet.
 *
 * Read-only by design: nothing here pays, holds or releases anyone. The disbursement
 * window is walked up to its Amounts step to check the part-payment guard, then closed.
 * Tests that need an approved run with somebody left to pay skip when the company has none.
 */
import { expect, test } from '@playwright/test'

const API = process.env.NEXT_PUBLIC_BACKEND_API_URL || 'http://127.0.0.1:8000'

/**
 * The signed-in user's access token. `secureTokenManager` stores it encrypted, keyed on the
 * browser fingerprint it keeps beside it, so it is decrypted here the same way the app does.
 */
const authHeaders = async (page) => {
  const token = await page.evaluate(() => {
    const encrypted = localStorage.getItem('_backup_sec_access_token')
    const fp = localStorage.getItem('sec_stable_fp') || ''
    if (!encrypted) return ''
    let hash = 0
    for (let i = 0; i < fp.length; i += 1) { hash = (hash << 5) - hash + fp.charCodeAt(i); hash &= hash }
    const key = Math.abs(hash)
    const layer2 = JSON.parse(atob(encrypted)).d.split('').reverse().join('')
    let layer1 = ''
    for (let i = 0; i < layer2.length; i += 2) {
      layer1 += String.fromCharCode(parseInt(layer2.substr(i, 2), 16) ^ key % 255)
    }
    return JSON.parse(decodeURIComponent(atob(layer1))).data
  })
  return { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
}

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
    if (run) return { run, companyId: company.id }
  }
  return null
}

test.describe('Payroll Disbursement', () => {
  test('the menu offers Payroll Disbursement under Payroll', async ({ page }) => {
    await page.goto('/payroll/payroll-disbursement')
    // On narrow screens the sidebar sits behind the hamburger; its groups start collapsed.
    const group = page.getByRole('button', { name: 'Payroll', exact: true })
    await expect(page.getByText('Ready to Pay')).toBeVisible()
    if (!(await group.isVisible())) await page.locator('button.button-toggle-menu').click()
    const link = page.getByRole('menuitem', { name: 'Payroll Disbursement' }).first()
    if (!(await link.isVisible())) await group.click()
    await expect(link).toBeVisible()
  })

  test('the queue shows its KPI strip and only runs awaiting payment', async ({ page }) => {
    await page.goto('/payroll/payroll-disbursement')
    await expect(page.getByText('Ready to Pay')).toBeVisible()
    await expect(page.getByText('On Hold').first()).toBeVisible()
    await expect(page.getByText('Awaiting Disbursement')).toBeVisible()
    // Every status badge in the queue is Approved — nothing paid in full is listed.
    const badges = page.locator('table .badge')
    const count = await badges.count()
    for (let i = 0; i < count; i += 1) {
      await expect(badges.nth(i)).not.toHaveText(/^Paid$/)
    }
  })

  test('the workspace tabs and the part-payment guard', async ({ page }) => {
    await page.goto('/payroll/payroll-disbursement')
    const target = await findPayableRun(page)
    test.skip(!target, 'No approved run with anybody left to pay')

    await page.goto(`/payroll/payroll-disbursement/${target.run.id}?company_id=${target.companyId}`)
    for (const tab of ['To Pay', 'On Hold', 'Paid', 'Payments', 'Bank Advices', 'Vouchers']) {
      await expect(page.getByRole('button', { name: new RegExp(`^${tab}`) }).first()).toBeVisible()
    }

    await page.getByRole('button', { name: /^Disburse/ }).first().click()
    const modal = page.locator('.modal-dialog')
    await expect(modal.getByText('Disburse Payroll')).toBeVisible()
    await modal.getByRole('button', { name: 'Continue' }).click()
    await expect(modal.getByText('Pay now')).toBeVisible()

    // More than is owed is refused before anything is sent.
    const input = modal.locator('input[type="number"]').last()
    await input.fill('999999999')
    await expect(modal.getByText(/^Only .* is owed$/)).toBeVisible()
    await expect(modal.getByRole('button', { name: 'Continue' })).toBeDisabled()

    await modal.getByRole('button', { name: 'Pay everyone in full' }).click()
    await expect(modal.getByRole('button', { name: 'Continue' })).toBeEnabled()
    await modal.getByRole('button', { name: 'Cancel' }).click()
  })

  test('selection is kept across pages and can take everyone matching', async ({ page }) => {
    await page.goto('/payroll/payroll-disbursement')
    const target = await findPayableRun(page)
    test.skip(!target, 'No approved run with anybody left to pay')

    await page.goto(`/payroll/payroll-disbursement/${target.run.id}?company_id=${target.companyId}`)
    await page.getByRole('button', { name: 'Select', exact: true }).click()
    const boxes = page.locator('table tbody input[type=checkbox]')
    await boxes.first().check()
    const pager = page.locator('.pagination').getByText('2', { exact: true })
    if (await pager.count()) {
      await pager.first().click()
      await expect(boxes.first()).not.toBeChecked()
      await page.locator('.pagination').getByText('1', { exact: true }).first().click()
      await expect(boxes.first()).toBeChecked()
    }
    await page.locator('table thead input[type=checkbox]').check()
    const all = page.getByRole('button', { name: /^Select all \d+ matching$/ })
    if (await all.count()) {
      await all.click()
      await expect(page.getByText(/everyone matching/)).toBeVisible()
    }
    await page.getByRole('button', { name: 'Clear' }).click()
    await expect(page.getByRole('button', { name: 'Disburse Selected' })).toBeDisabled()
  })

  test('the payroll run page sends Disburse to the disbursement page', async ({ page }) => {
    await page.goto('/payroll/payroll-disbursement')
    const target = await findPayableRun(page)
    test.skip(!target, 'No approved run with anybody left to pay')

    await page.goto(`/payroll/payroll-run-management/${target.run.id}?company_id=${target.companyId}`)
    await page.getByRole('button', { name: /^Disburse$/ }).first().click()
    await expect(page).toHaveURL(new RegExp(`/payroll/payroll-disbursement/${target.run.id}`))
  })

  test('the records sheet opens the disbursement page', async ({ page }) => {
    await page.goto('/payroll/payroll-disbursement')
    const target = await findPayableRun(page)
    test.skip(!target, 'No approved run with anybody left to pay')

    await page.goto(`/payroll/payroll-run-management/${target.run.id}/records?company_id=${target.companyId}`)
    await page.getByRole('button', { name: /^Disbursement/ }).click()
    await page.getByText('Open Payroll Disbursement').click()
    await expect(page).toHaveURL(new RegExp(`/payroll/payroll-disbursement/${target.run.id}`))
  })

  test('the run list shows the pipeline strip', async ({ page }) => {
    await page.goto('/payroll/payroll-run-management')
    for (const stage of ['Draft', 'Calculated', 'Finalized', 'Awaiting Pay', 'Paid', 'All Runs']) {
      await expect(page.getByText(stage, { exact: true }).first()).toBeVisible()
    }
  })
})
