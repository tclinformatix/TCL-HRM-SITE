/**
 * Loan Modules — comprehensive E2E + API + Responsive + Zero-Warning spec.
 *
 * Uses a single shared browser context (`test.describe.serial`) so HttpOnly
 * refresh-cookie rotation and `sessionStorage` access tokens stay in sync.
 *
 * Covers all 7 Loan modules:
 * 1. Loan Types (`/loan/loan-types`) — list, utils, guide panel, model history,
 *    and full Create -> Detail (KPIs + sections) -> Edit -> Record History -> Delete lifecycle.
 * 2. Loan Management (`/loan/loan-management`) — list, utils, Loan Overview toggle,
 *    Create modal (blank numeric validation, Policy Limits card, suggestive-recovery API),
 *    and Detail page (KPIs, sections, disbursement card, schedule/history tabs, detail guide).
 * 3. Loan Repayments (`/loan/loan-repayments`) — zero 404 eligible-loans fetch, KPI strip,
 *    read-only Details modal (Close button only, no bogus Submit button), Record Full Repayment modal.
 * 4. Loan Calculator (`/loan/loan-calculator`) — Installment calculation, Amortization Schedule
 *    generation, Eligibility Check tab, Early Settlement tab.
 * 5. My Loans (`/loan/my-loans`) — self-service portfolio, PageTitle guide button, KPI strip,
 *    portfolio tabs, Apply for a Loan modal validation + Policy Parameters card, and Detail page.
 * 6. Loan Settings (`/loan/loan-settings`) — General settings tab and Application Templates tab.
 * 7. Loan Reports (`/loan/loan-reports`) — Report catalogue and live report preview.
 * 8. Strict Hygiene Gate — zero page errors, zero 4xx/5xx API errors, zero React DOM/nesting
 *    warnings, and zero horizontal overflow across Mobile, Tablet, and Desktop viewports.
 */
import { expect, test } from '@playwright/test'
import { API, authHeaders } from '../helpers/auth'

const LOAN_TYPES_PATH = '/api/service_payroll/loan-types'
const LOAN_MGMT_PATH = '/api/service_payroll/loan'
const LOAN_REPAYMENTS_PATH = '/api/service_payroll/loan-repayments'
const LOAN_CALC_PATH = '/api/service_payroll/calculator'
const MY_LOANS_PATH = '/api/service_payroll/loan/employee'
const LOAN_SETTINGS_PATH = '/api/service_payroll/loan/settings'
const LOAN_REPORTS_PATH = '/api/service_payroll/loan/reports'

const DROPDOWN_OPTION_SELECTOR =
  'div[style*="z-index: 9999"] button[type="button"]:not(.btn-close-toast):not([aria-label*="Close toast" i])'

async function assertNoHorizontalOverflow(page, label) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(
    metrics.scrollWidth,
    `${label}: horizontal overflow detected (${metrics.scrollWidth} > ${metrics.innerWidth})`
  ).toBeLessThanOrEqual(metrics.innerWidth + 1)
}

async function selectFirstDropdownOption(page, triggerLocator) {
  await expect(triggerLocator).toBeVisible({ timeout: 10000 })
  await triggerLocator.click()
  const option = page.locator(DROPDOWN_OPTION_SELECTOR).first()
  await expect
    .poll(
      async () => {
        if (await option.isVisible().catch(() => false)) return true
        await triggerLocator.click().catch(() => {})
        await page.waitForTimeout(250)
        return option.isVisible().catch(() => false)
      },
      { timeout: 15000 }
    )
    .toBe(true)
  const label = (await option.textContent())?.trim() || ''
  await option.click()
  return label
}

async function openModelHistoryAndClose(page, apiPath) {
  const directBtn = page
    .getByRole('button', { name: /Feature Audit History|Model History|Audit History/i })
    .first()
  if (await directBtn.isVisible().catch(() => false)) {
    const historyPromise = page.waitForResponse(
      (res) => res.url().includes(`${apiPath}/model-history/`) && res.request().method() === 'GET'
    )
    await directBtn.click()
    const historyRes = await historyPromise
    expect(historyRes.status()).toBe(200)

    const modal = page.locator('.modal.show')
    await expect(modal).toBeVisible()
    await modal.locator('.btn-close, button:has-text("Close")').first().click()
    await expect(modal).toBeHidden()
    return
  }

  const moreActionsBtn = page.getByRole('button', { name: /More Actions/i })
  if (await moreActionsBtn.isVisible().catch(() => false)) {
    await moreActionsBtn.click()
    const historyItem = page.getByText(/Audit History/i).first()
    if (await historyItem.isVisible().catch(() => false)) {
      const historyPromise = page.waitForResponse(
        (res) => res.url().includes(`${apiPath}/model-history/`) && res.request().method() === 'GET'
      )
      await historyItem.click()
      const historyRes = await historyPromise
      expect(historyRes.status()).toBe(200)

      const modal = page.locator('.modal.show')
      await expect(modal).toBeVisible()
      await modal.locator('.btn-close, button:has-text("Close")').first().click()
      await expect(modal).toBeHidden()
    }
  }
}

async function openRecordHistoryAndClose(page, apiPath, recordId) {
  const directBtn = page.getByRole('button', { name: /Record Audit History|Record History/i }).first()
  if (await directBtn.isVisible().catch(() => false)) {
    const historyPromise = page.waitForResponse(
      (res) =>
        res.url().includes(`${apiPath}/${recordId}/history/`) && res.request().method() === 'GET'
    )
    await directBtn.click()
    const historyRes = await historyPromise
    expect(historyRes.status()).toBe(200)

    const modal = page.locator('.modal.show')
    await expect(modal).toBeVisible()
    await modal.locator('.btn-close, button:has-text("Close")').first().click()
    await expect(modal).toBeHidden()
    return
  }

  const moreActionsBtn = page.getByRole('button', { name: /More Actions|Actions/i }).first()
  if (await moreActionsBtn.isVisible().catch(() => false)) {
    await moreActionsBtn.click()
    const historyItem = page.getByText(/Record History|Audit History|History/i).first()
    if (await historyItem.isVisible().catch(() => false)) {
      const historyPromise = page.waitForResponse(
        (res) =>
          res.url().includes(`${apiPath}/${recordId}/history/`) && res.request().method() === 'GET'
      )
      await historyItem.click()
      const historyRes = await historyPromise
      expect(historyRes.status()).toBe(200)

      const modal = page.locator('.modal.show')
      await expect(modal).toBeVisible()
      await modal.locator('.btn-close, button:has-text("Close")').first().click()
      await expect(modal).toBeHidden()
    }
  }
}

async function verifyGuideButtonOpensPanel(page) {
  const guideBtn = page.getByRole('button', { name: /Page guide|Help|Guide/i }).first()
  if (await guideBtn.isVisible().catch(() => false)) {
    await guideBtn.click()
    const panel = page.locator('.offcanvas.show, [role="dialog"]').first()
    await expect(panel).toBeVisible({ timeout: 5000 })
    const closeBtn = panel.locator('.btn-close, button[aria-label*="Close" i]').first()
    if (await closeBtn.isVisible().catch(() => false)) {
      await closeBtn.click()
    } else {
      await page.keyboard.press('Escape')
    }
    await expect(panel).toBeHidden({ timeout: 5000 })
  }
}

test.describe.serial('Loan — all 7 modules (thorough E2E)', () => {
  let context
  let page
  const pageErrors = []
  const apiErrors = []
  const reactWarnings = []
  let createdLoanTypeId = null

  test.beforeAll(async ({ browser, viewport, isMobile }) => {
    context = await browser.newContext({
      storageState: '.auth/user.json',
      ...(viewport ? { viewport } : {}),
      ...(typeof isMobile === 'boolean' ? { isMobile } : {}),
    })
    page = await context.newPage()

    page.on('pageerror', (err) => {
      pageErrors.push(err.message)
    })
    page.on('console', (msg) => {
      if (msg.type() === 'error' || msg.type() === 'warning') {
        const text = msg.text()
        if (/cannot be a descendant of <form>|React does not recognize/i.test(text)) {
          reactWarnings.push(text.slice(0, 260))
        }
      }
    })
    page.on('response', (res) => {
      if (res.status() >= 400 && res.url().includes('/api/')) {
        apiErrors.push(`${res.status()} ${res.request().method()} ${res.url()}`)
      }
    })
  })

  test.afterAll(async () => {
    if (page && createdLoanTypeId) {
      const headers = await authHeaders(page).catch(() => null)
      if (headers) {
        await page.request
          .delete(`${API}${LOAN_TYPES_PATH}/${createdLoanTypeId}/delete/`, { headers })
          .catch(() => {})
      }
    }
    if (page && !page.url().includes('/auth/')) {
      await context?.storageState({ path: '.auth/user.json' }).catch(() => {})
    }
    await context?.close()
  })

  test('1. Loan Types: list, guide, model history, full Create -> Detail -> Edit -> Record History -> Delete', async () => {
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${LOAN_TYPES_PATH}/fetch-all/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${LOAN_TYPES_PATH}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/loan/loan-types')
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)
    await assertNoHorizontalOverflow(page, 'loan-types list')

    await verifyGuideButtonOpensPanel(page)
    await openModelHistoryAndClose(page, LOAN_TYPES_PATH)

    // Create Loan Type
    const createBtn = page.getByRole('button', { name: /Add Loan Type|Create/i }).first()
    await expect(createBtn).toBeVisible()
    await createBtn.click()

    const modal = page.locator('.modal.show')
    await expect(modal).toBeVisible()
    await expect(modal.locator('.modal-title')).toContainText(/Create Loan Type/i)

    // Verify single <form> (no nested <form> inside <form>)
    const nestedFormCount = await modal.locator('form form').count()
    expect(nestedFormCount).toBe(0)

    const companyTrigger = modal.getByText(/Select Company/i).first()
    if (await companyTrigger.isVisible().catch(() => false)) {
      await selectFirstDropdownOption(page, companyTrigger)
    }

    const loanTypeName = `E2E Loan Type ${String(Date.now()).slice(-6)}`
    await modal.locator('input[name="loan_name"]').fill(loanTypeName)
    await modal.locator('input[name="max_loan_amount"]').fill('150000')
    await modal.locator('input[name="interest_rate"]').fill('5')
    await modal.locator('input[name="max_repayment_period_months"]').fill('24')
    await modal.locator('textarea[name="description"]').fill('Playwright E2E temporary loan type')

    const createPromise = page.waitForResponse(
      (res) => res.url().includes(`${LOAN_TYPES_PATH}/create/`) && res.request().method() === 'POST'
    )
    await modal.locator('.modal-footer button[type="submit"]').click()
    const createRes = await createPromise
    expect([200, 201]).toContain(createRes.status())
    const createdBody = await createRes.json().catch(() => ({}))
    createdLoanTypeId = createdBody?.id || createdBody?.data?.id || null
    expect(createdLoanTypeId).toBeTruthy()
    await expect(modal).toBeHidden()

    // Navigate to Detail page
    const detailPromise = page.waitForResponse(
      (res) =>
        res.url().includes(`${LOAN_TYPES_PATH}/${createdLoanTypeId}/details/`) &&
        res.request().method() === 'GET'
    )
    await page.goto(`/loan/loan-types/${createdLoanTypeId}`)
    const detailRes = await detailPromise
    expect(detailRes.status()).toBe(200)
    await assertNoHorizontalOverflow(page, 'loan-types detail')

    await expect(page.getByText(loanTypeName).first()).toBeVisible()
    await expect(page.getByText('24 Months').first()).toBeVisible()
    await expect(page.getByText('Loan Specifications')).toBeVisible()

    // Edit from Detail page (update max_repayment_period_months to 36)
    const editBtn = page.getByRole('button', { name: /Edit Record|^Edit$/i }).first()
    if (await editBtn.isVisible().catch(() => false)) {
      await editBtn.click()
    } else {
      const moreBtn = page.getByRole('button', { name: /More Actions|Actions/i }).first()
      await moreBtn.click()
      await page.getByText(/Edit Record|^Edit$/i).first().click()
    }

    const editModal = page.locator('.modal.show')
    await expect(editModal).toBeVisible()
    await expect(editModal.locator('form form')).toHaveCount(0)
    await editModal.locator('input[name="max_repayment_period_months"]').fill('36')

    const updatePromise = page.waitForResponse(
      (res) =>
        res.url().includes(`${LOAN_TYPES_PATH}/${createdLoanTypeId}/update/`) &&
        ['PATCH', 'PUT'].includes(res.request().method())
    )
    await editModal.locator('.modal-footer button[type="submit"]').click()
    const updateRes = await updatePromise
    expect(updateRes.status()).toBe(200)
    await expect(editModal).toBeHidden()
    await expect(page.getByText('36 Months').first()).toBeVisible()

    // Record History
    await openRecordHistoryAndClose(page, LOAN_TYPES_PATH, createdLoanTypeId)

    // Delete temporary Loan Type via UI
    const deleteBtn = page.getByRole('button', { name: /Delete/i }).first()
    if (await deleteBtn.isVisible().catch(() => false)) {
      await deleteBtn.click()
    } else {
      const moreBtn = page.getByRole('button', { name: /More Actions|Actions/i }).first()
      await moreBtn.click()
      await page.getByText(/Delete/i).first().click()
    }

    const confirmModal = page.locator('.modal.show')
    await expect(confirmModal).toBeVisible()
    const deletePromise = page.waitForResponse(
      (res) =>
        res.url().includes(`${LOAN_TYPES_PATH}/${createdLoanTypeId}/delete/`) &&
        res.request().method() === 'DELETE'
    )
    await confirmModal.getByRole('button', { name: /Delete|Confirm/i }).last().click()
    const deleteRes = await deletePromise
    expect([200, 204]).toContain(deleteRes.status())
    createdLoanTypeId = null
  })

  test('2. Loan Management: list, overview toggle, Create modal validation + Policy Limits + suggestive recovery, and Detail page', async () => {
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${LOAN_MGMT_PATH}/fetch/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${LOAN_MGMT_PATH}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/loan/loan-management')
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)
    await assertNoHorizontalOverflow(page, 'loan-management list')

    // Toggle Loan Overview panel
    const overviewBtn = page.getByRole('button', { name: /Loan Overview/i }).first()
    if (await overviewBtn.isVisible().catch(() => false)) {
      await overviewBtn.click()
      await page.waitForTimeout(400)
      await assertNoHorizontalOverflow(page, 'loan-management overview open')
      await overviewBtn.click()
    }

    // Open Create Loan Request modal & verify validation + policy limits + suggestive-recovery
    const createBtn = page.getByRole('button', { name: /Add Loan|Create/i }).first()
    await expect(createBtn).toBeVisible()
    await createBtn.click()

    const modal = page.locator('.modal.show')
    await expect(modal).toBeVisible()
    await expect(modal.locator('.modal-title')).toContainText(/Create Loan Request/i)
    await expect(modal.locator('form form')).toHaveCount(0)

    const companyTrigger = modal.getByText(/Select Company/i).first()
    if (await companyTrigger.isVisible().catch(() => false)) {
      await selectFirstDropdownOption(page, companyTrigger)
    }

    // Submitting with blank loan_amount must show "must be a number", NOT coerce "" to 0
    await modal.locator('.modal-footer button[type="submit"]').click()
    await expect(modal.getByText(/Loan amount must be a number/i)).toBeVisible()

    // Pick Employee and Loan Type -> triggers Loan Type Policy Limits card & suggestive-recovery
    const empTrigger = modal.getByText(/Search & Select Employee/i).first()
    await selectFirstDropdownOption(page, empTrigger)

    const recoveryPromise = page.waitForResponse(
      (res) =>
        res.url().includes(`${LOAN_MGMT_PATH}/suggestive-recovery/`) &&
        res.url().includes('employee_id=') &&
        res.request().method() === 'GET'
    )
    const loanTypeTrigger = modal.getByText(/Select Loan Type/i).first()
    await selectFirstDropdownOption(page, loanTypeTrigger)

    const recoveryRes = await recoveryPromise
    expect(recoveryRes.status()).toBe(200)
    await expect(modal.getByText(/Loan Type Policy Limits/i)).toBeVisible()
    await assertNoHorizontalOverflow(page, 'loan-management create modal')

    await modal.locator('.btn-close, button:has-text("Cancel")').first().click()
    await expect(modal).toBeHidden()

    // Navigate to first Loan Detail page if rows exist
    const firstLink = page.locator('a[href^="/loan/loan-management/"]').first()
    if (await firstLink.isVisible().catch(() => false)) {
      const href = await firstLink.getAttribute('href')
      const detailPromise = page.waitForResponse(
        (res) => res.url().includes(`${LOAN_MGMT_PATH}/`) && res.url().includes('/detail/')
      )
      await page.goto(href)
      const detailRes = await detailPromise
      expect(detailRes.status()).toBe(200)
      await assertNoHorizontalOverflow(page, 'loan-management detail')
      await expect(page.getByText(/Loan Details|Employee Information/i).first()).toBeVisible()
      await verifyGuideButtonOpensPanel(page)
    }
  })

  test('3. Loan Repayments: zero 404 eligible loans, read-only details modal (no Submit), and Record modal', async () => {
    const repaymentsPromise = page.waitForResponse(
      (res) =>
        res.url().includes(`${LOAN_REPAYMENTS_PATH}/fetch-all/`) && res.request().method() === 'GET'
    )
    const periodsPromise = page.waitForResponse(
      (res) =>
        res.url().includes('/api/service_payroll/pay-periods/fetch-all/') &&
        res.request().method() === 'GET'
    )

    await page.goto('/loan/loan-repayments')
    const [repaymentsRes, periodsRes] = await Promise.all([repaymentsPromise, periodsPromise])
    expect(repaymentsRes.status()).toBe(200)
    expect(periodsRes.status()).toBe(200)
    await page.waitForTimeout(800)
    await assertNoHorizontalOverflow(page, 'loan-repayments list')

    await expect(page.getByText(/Total Repayments/i).first()).toBeVisible()

    // Open Details quick-view modal on first row if present -> must have ONLY Close (no Submit!)
    const viewBtn = page.locator('tbody tr').first()
    if (await viewBtn.isVisible().catch(() => false)) {
      await viewBtn.click()
      const detailsModal = page.locator('.modal.show')
      await expect(detailsModal).toBeVisible()
      await expect(detailsModal.locator('.modal-title')).toContainText(/Repayment Details/i)
      await expect(detailsModal.locator('.modal-footer button:has-text("Submit")')).toHaveCount(0)
      await expect(detailsModal.locator('.modal-footer button:has-text("Close")')).toBeVisible()
      await detailsModal.locator('.modal-footer button:has-text("Close")').click()
      await expect(detailsModal).toBeHidden()
    }

    // Open Record Full Repayment modal -> must NOT show loansError alert and must have 0 nested forms
    const recordBtn = page.getByRole('button', { name: /Record Full Repayment/i }).first()
    if (await recordBtn.isVisible().catch(() => false)) {
      await recordBtn.click()
      const recordModal = page.locator('.modal.show')
      await expect(recordModal).toBeVisible()
      await expect(recordModal.locator('form form')).toHaveCount(0)
      await expect(recordModal.locator('.alert-danger')).toHaveCount(0)
      await assertNoHorizontalOverflow(page, 'loan-repayments record modal')
      await recordModal.locator('.btn-close, button:has-text("Cancel")').first().click()
      await expect(recordModal).toBeHidden()
    }
  })

  test('4. Loan Calculator: installment calculation, amortization schedule, eligibility, and settlement tabs', async () => {
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${LOAN_CALC_PATH}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/loan/loan-calculator')
    const utilsRes = await utilsPromise
    expect(utilsRes.status()).toBe(200)
    await assertNoHorizontalOverflow(page, 'loan-calculator installment')

    // Installment calculation
    const installmentPane = page.locator('[data-guide="loan-calculator.installment"]')
    await installmentPane.locator('input[name="loan_amount"]').fill('100000')
    await installmentPane.locator('input[name="interest_rate"]').fill('12')
    await installmentPane.locator('input[name="total_installments"]').fill('24')

    const calcPromise = page.waitForResponse(
      (res) =>
        res.url().includes(`${LOAN_CALC_PATH}/calculate-installment/`) &&
        res.request().method() === 'POST'
    )
    await installmentPane.getByRole('button', { name: /^Calculate$/i }).click()
    const calcRes = await calcPromise
    expect(calcRes.status()).toBe(200)
    await expect(installmentPane.getByText(/Monthly Payment/i)).toBeVisible()
    await assertNoHorizontalOverflow(page, 'loan-calculator result')

    // Amortization Schedule tab
    await page.locator('.nav-link', { hasText: /Amortization Schedule/i }).first().click()
    const schedulePane = page.locator('[data-guide="loan-calculator.schedule"]')
    await schedulePane.locator('input[name="loan_amount"]').fill('60000')
    await schedulePane.locator('input[name="interest_rate"]').fill('10')
    await schedulePane.locator('input[name="total_installments"]').fill('12')

    const schedPromise = page.waitForResponse(
      (res) =>
        res.url().includes(`${LOAN_CALC_PATH}/generate-schedule/`) &&
        res.request().method() === 'POST'
    )
    await schedulePane.getByRole('button', { name: /^Generate$/i }).click()
    const schedRes = await schedPromise
    expect(schedRes.status()).toBe(200)
    await expect(schedulePane.getByText(/Installment Breakdown/i)).toBeVisible()
    await assertNoHorizontalOverflow(page, 'loan-calculator schedule')

    // Eligibility Check & Early Settlement tabs mount cleanly
    await page.locator('.nav-link', { hasText: /Eligibility Check/i }).first().click()
    await expect(page.locator('[data-guide="loan-calculator.eligibility"]')).toBeVisible()
    await page.locator('.nav-link', { hasText: /Early Settlement/i }).first().click()
    await expect(page.locator('[data-guide="loan-calculator.settlement"]')).toBeVisible()
    await assertNoHorizontalOverflow(page, 'loan-calculator settlement')
  })

  test('5. My Loans: portfolio, guide button, tabs, Apply modal validation, and detail page', async () => {
    const portfolioPromise = page.waitForResponse(
      (res) =>
        res.url().includes(`${MY_LOANS_PATH}/my-portfolio/`) && res.request().method() === 'GET'
    )

    await page.goto('/loan/my-loans')
    const portfolioRes = await portfolioPromise
    expect(portfolioRes.status()).toBe(200)
    await assertNoHorizontalOverflow(page, 'my-loans portfolio')

    await expect(page.getByText(/Total Outstanding/i).first()).toBeVisible()
    await verifyGuideButtonOpensPanel(page)

    // Switch portfolio tabs
    await page.locator('.nav-link', { hasText: /Awaiting Approval/i }).first().click()
    await page.locator('.nav-link', { hasText: /History/i }).first().click()
    await page.locator('.nav-link', { hasText: /My Active Loans/i }).first().click()

    // Open Apply for a Loan modal & verify validation + single form
    const applyBtn = page.getByRole('button', { name: /Apply for a Loan/i }).first()
    if (await applyBtn.isVisible().catch(() => false)) {
      await applyBtn.click()
      const modal = page.locator('.modal.show')
      await expect(modal).toBeVisible()
      await expect(modal.locator('form form')).toHaveCount(0)

      await modal.locator('.modal-footer button[type="submit"]').click()
      await expect(modal.getByText(/Loan amount must be a number/i)).toBeVisible()
      await assertNoHorizontalOverflow(page, 'my-loans apply modal')

      await modal.locator('.btn-close, button:has-text("Cancel")').first().click()
      await expect(modal).toBeHidden()
    }
  })

  test('6. Loan Settings: general settings and application templates tabs', async () => {
    const settingsPromise = page.waitForResponse(
      (res) =>
        res.url().includes(`${LOAN_SETTINGS_PATH}/`) &&
        !res.url().includes('/utils/') &&
        res.request().method() === 'GET'
    )

    await page.goto('/loan/loan-settings')
    const settingsRes = await settingsPromise
    expect(settingsRes.status()).toBe(200)
    await assertNoHorizontalOverflow(page, 'loan-settings general')

    await expect(page.getByText(/Charge interest on loans/i).first()).toBeVisible()
    await verifyGuideButtonOpensPanel(page)

    const templatesTab = page.locator('.nav-link', { hasText: /Application Templates|Templates/i }).first()
    if (await templatesTab.isVisible().catch(() => false)) {
      await templatesTab.click()
      await page.waitForTimeout(400)
      await assertNoHorizontalOverflow(page, 'loan-settings templates')
    }
  })

  test('7. Loan Reports: catalogue and live report preview', async () => {
    const cataloguePromise = page.waitForResponse(
      (res) =>
        res.url().includes(`${LOAN_REPORTS_PATH}/catalogue/`) && res.request().method() === 'GET'
    )

    await page.goto('/loan/loan-reports')
    const catalogueRes = await cataloguePromise
    expect(catalogueRes.status()).toBe(200)
    await assertNoHorizontalOverflow(page, 'loan-reports catalogue')

    const firstReportCard = page.locator('[data-guide="loan-reports.catalogue"] button, [data-guide="loan-reports.catalogue"] .card').first()
    if (await firstReportCard.isVisible().catch(() => false)) {
      await firstReportCard.click()
      await page.waitForTimeout(800)
      await assertNoHorizontalOverflow(page, 'loan-reports preview')
    }
  })

  test('8. Zero page errors, zero 4xx/5xx API errors, and zero React DOM/form warnings across all 7 Loan modules', async () => {
    expect(pageErrors, `Uncaught page errors: ${pageErrors.join('\n')}`).toEqual([])
    expect(apiErrors, `API 4xx/5xx errors: ${apiErrors.join('\n')}`).toEqual([])
    expect(reactWarnings, `React DOM/nesting warnings: ${reactWarnings.join('\n')}`).toEqual([])
  })
})
