/**
 * Payroll Disbursement — raising and attaching a bank advice from the Disburse window.
 *
 * The Payment step can pick an existing advice or create one from the batch. Creating
 * swaps the Disburse window out for the Generate Bank Advice window and brings it back,
 * with the batch intact, when that one closes.
 *
 * Read-only unless `E2E_ALLOW_WRITES=1`: the write test raises a *draft* advice, checks it
 * attaches and detaches, then deletes it. Nothing is ever disbursed.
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
    if (run) return { run, companyId: company.id }
  }
  return null
}

const disburseModal = (page) =>
  page.locator('.modal.show .modal-content').filter({ hasText: 'Disburse Payroll' })
const generateModal = (page) =>
  page.locator('.modal.show .modal-content').filter({ hasText: 'Generate Bank Advice' })

/** Open the Disburse window and walk it to the Payment step, part-paying the first row. */
const openOnPaymentStep = async (page) => {
  await page.goto('/payroll/payroll-disbursement')
  const target = await findPayableRun(page)
  test.skip(!target, 'No approved run with anybody left to pay')

  await page.goto(`/payroll/payroll-disbursement/${target.run.id}?company_id=${target.companyId}`)
  await page.getByRole('button', { name: /^Disburse/ }).first().click()
  const modal = disburseModal(page)
  await expect(modal).toBeVisible()

  await modal.getByRole('button', { name: 'Continue' }).click()
  // Amounts — pay the first person half of what they are owed.
  await expect(modal.getByText('Pay now')).toBeVisible()
  const first = modal.locator('tbody input[type="number"]').first()
  const owed = parseFloat(await first.getAttribute('placeholder'))
  await first.fill((Math.floor(owed * 50) / 100).toFixed(2))
  await expect(modal.getByText(/paid in part/)).toBeVisible()
  // AppModal ignores a second submit within 400ms of the first, so retry the click.
  await expect(async () => {
    await modal.getByRole('button', { name: 'Continue' }).click()
    await expect(modal.getByText('Bank Advice', { exact: true })).toBeVisible({ timeout: 1000 })
  }).toPass({ timeout: 10000 })
  return { target, modal }
}

test.describe('Disburse window — bank advice', () => {
  test('Create swaps the windows and Cancel brings the batch back', async ({ page }) => {
    const { modal } = await openOnPaymentStep(page)
    const summary = await modal.locator('text=/selected ·/').first().innerText()

    await modal.getByRole('button', { name: 'Create bank advice' }).click()

    // The Disburse window steps aside; the Generate window takes its place.
    await expect(generateModal(page)).toBeVisible()
    await expect(disburseModal(page)).toHaveCount(0)
    await expect(generateModal(page).getByText('Issue now')).toBeVisible()

    // Flagged rows (several reasons each) are shown and expanded by default; none of it
    // may push the modal wider than itself.
    await expect(generateModal(page).getByText(/employees selected/)).toBeVisible()
    const overflow = await generateModal(page).locator('.modal-body').evaluate(
      (body) => body.scrollWidth - body.clientWidth)
    expect(overflow).toBeLessThanOrEqual(1)

    await generateModal(page).getByRole('button', { name: 'Cancel' }).click()

    // Back on the Payment step with the same batch and the part-payment still in it.
    await expect(generateModal(page)).toHaveCount(0)
    await expect(disburseModal(page)).toBeVisible()
    await expect(modal.getByText('Bank Advice', { exact: true })).toBeVisible()
    await expect(modal.locator('text=/selected ·/').first()).toHaveText(summary)
    await expect(modal.getByRole('button', { name: 'Amounts', exact: true })).toBeVisible()

    await modal.getByRole('button', { name: 'Cancel' }).click()
  })

  test('a draft raised from the batch attaches, and the × detaches it', async ({ page }) => {
    test.skip(process.env.E2E_ALLOW_WRITES !== '1', 'Set E2E_ALLOW_WRITES=1 to raise a draft advice')
    const { modal } = await openOnPaymentStep(page)
    const summary = await modal.locator('text=/selected ·/').first().innerText()

    await modal.getByRole('button', { name: 'Create bank advice' }).click()
    const generate = generateModal(page)
    await expect(generate).toBeVisible()
    // Wait for the candidates to load, then make sure the letter is addressed somewhere.
    await expect(generate.getByText(/employees selected/)).toBeVisible()
    const bankName = generate.getByPlaceholder('e.g. Trust Bank Ltd')
    if (!(await bankName.inputValue())) await bankName.fill('E2E Test Bank')
    await generate.getByLabel('Issue now').uncheck()

    const created = page.waitForResponse((r) =>
      r.url().includes('/bank-advice/generate/') && r.request().method() === 'POST')
    await generate.getByRole('button', { name: 'Generate Advice' }).click()
    const response = await created
    expect(response.status(), await response.text()).toBe(201)
    const advice = await response.json()

    try {
      expect(advice.status).toBe('DRAFT')
      // The part-payment went onto the letter, not the whole balance.
      expect(advice.lines.some((line) => parseFloat(line.amount) > 0)).toBeTruthy()

      // Back in the Disburse window, attached, still on the Payment step.
      await expect(disburseModal(page)).toBeVisible()
      await expect(modal.getByText(advice.reference_no)).toBeVisible()
      await expect(modal.getByText('Draft', { exact: true })).toBeVisible()
      await expect(modal.getByText(/Will be issued when you disburse/)).toBeVisible()
      await expect(modal.getByText('Bank Advice', { exact: true })).toBeVisible()
      // The letter is the batch now — no Amounts step to type over it.
      await expect(modal.getByRole('button', { name: 'Amounts', exact: true })).toHaveCount(0)

      // The × puts the batch back as it was.
      await modal.getByRole('button', { name: 'Remove bank advice' }).click()
      await expect(modal.getByText(advice.reference_no)).toHaveCount(0)
      await expect(modal.getByRole('button', { name: 'Amounts', exact: true })).toBeVisible()
      await expect(modal.getByRole('button', { name: 'Create bank advice' })).toBeVisible()
      await expect(modal.locator('text=/selected ·/').first()).toHaveText(summary)

      // And it can be re-attached from the dropdown.
      await modal.getByText('Pay against a bank advice…').click()
      await page.getByText(advice.reference_no, { exact: false }).last().click()
      await expect(modal.getByText('Draft', { exact: true })).toBeVisible()

      await modal.getByRole('button', { name: 'Cancel' }).click()
    } finally {
      const headers = await authHeaders(page)
      await page.request.delete(
        `${API}/api/service_payroll/payroll/bank-advice/${advice.id}/`, { headers })
    }
  })
})
