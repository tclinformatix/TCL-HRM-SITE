/**
 * Promotion & Appraisal — comprehensive E2E + API + Responsive + Zero-Warning spec.
 *
 * Uses a single shared browser context (`test.describe.serial`) so HttpOnly
 * refresh-cookie rotation and `sessionStorage` access tokens stay in sync.
 *
 * Covers all 5 Promotion & Appraisal sidebar modules:
 * 1. Salary Appraisal Settings (`/salary-appraisal/company-salary-appraisal-settings` + `[id]`)
 * 2. My Salary Increment Requests (`/salary-appraisal/employee-salary-increment-request` + `[id]`)
 * 3. Employee Salary Increment Management (`/salary-appraisal/employee-salary-increment-management` + `[id]`)
 * 4. Employee Promotion and Appraisals (`/salary-appraisal/hr-salary-appraisal` + `[id]`) — full Create -> Detail -> Edit -> History -> Delete lifecycle
 * 5. Automated Salary Appraisals (`/salary-appraisal/automated-salary-appraisal` + `[id]`)
 * 6. Strict Hygiene Gate — zero page errors, zero 4xx/5xx API errors, zero React DOM warnings, and zero horizontal overflow across Desktop, Tablet, and Mobile.
 */
import { expect, test } from '@playwright/test'
import { API, authHeaders } from '../helpers/auth'

const SETTINGS_API = '/api/salary_appraisal/company-salary-appraisal-settings'
const SELF_INCREMENT_API = '/api/salary_appraisal/salary-appraisal'
const MGMT_INCREMENT_API = '/api/salary_appraisal/salary-increment-management'
const HR_APPRAISAL_API = '/api/salary_appraisal/hr-salary-appraisal'
const AUTO_APPRAISAL_API = '/api/salary_appraisal/company-salary-appraisal'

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

async function selectDropdownOption(page, triggerLocator, preferredText = null) {
  await expect(triggerLocator).toBeVisible({ timeout: 10000 })
  await triggerLocator.click()
  const baseOptions = page.locator(DROPDOWN_OPTION_SELECTOR)
  await expect
    .poll(
      async () => {
        const count = await baseOptions.count()
        if (count > 0 && (await baseOptions.first().isVisible().catch(() => false))) return true
        await triggerLocator.click().catch(() => {})
        await page.waitForTimeout(250)
        return (await baseOptions.count()) > 0 && (await baseOptions.first().isVisible().catch(() => false))
      },
      { timeout: 15000 }
    )
    .toBe(true)

  const target = preferredText
    ? baseOptions.filter({ hasText: preferredText }).first()
    : baseOptions.first()
  await expect(target).toBeVisible({ timeout: 5000 })
  const label = (await target.textContent())?.trim() || ''
  await target.click()
  return label
}

async function openModelHistoryAndClose(page, apiPath) {
  const moreActionsBtn = page.getByRole('button', { name: /More Actions/i }).first()
  if (await moreActionsBtn.isVisible().catch(() => false)) {
    const expanded = await moreActionsBtn.getAttribute('aria-expanded')
    if (expanded !== 'true') {
      await moreActionsBtn.click()
      await page.waitForTimeout(300)
    }
    const historyItem = page
      .getByRole('button', { name: /Feature Audit History|Model History|Audit History/i })
      .or(page.locator('.dropdown-menu.show .dropdown-item', { hasText: /Audit History|Model History/i }))
      .first()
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
      return
    }
  }

  const directBtn = page
    .getByRole('button', { name: /Feature Audit History|Model History|Audit History|History/i })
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
  }
}

async function openDetailDropdownAction(page, labelRegex) {
  const directBtn = page.getByRole('button', { name: labelRegex }).first()
  if (await directBtn.isVisible().catch(() => false)) {
    await directBtn.click()
    return
  }
  const actionsBtn = page.getByRole('button', { name: /^Actions$|More Actions/i }).first()
  await expect(actionsBtn).toBeVisible({ timeout: 10000 })
  await actionsBtn.click()
  const item = page
    .locator('.dropdown-menu.show .dropdown-item, .dropdown-menu.show button, [role="menu"] button')
    .filter({ hasText: labelRegex })
    .or(page.getByRole('button', { name: labelRegex }))
    .last()
  await expect(item).toBeVisible({ timeout: 5000 })
  await item.click()
}

async function verifyGuideButtonOpensPanel(page) {
  const guideBtn = page.getByRole('button', { name: /Page guide|Help|Guide/i }).first()
  await expect(guideBtn).toBeVisible({ timeout: 8000 })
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

async function openFirstRowDetail(page, baseUrl) {
  const firstRow = page.locator('tbody tr').first()
  await expect(firstRow).toBeVisible({ timeout: 12000 })

  const viewDirect = firstRow.getByRole('button', { name: /View Details|View/i }).first()
  if (await viewDirect.isVisible().catch(() => false)) {
    await viewDirect.click()
    await page.waitForURL((u) => new RegExp(`${baseUrl}/\\d+`).test(u.pathname), { timeout: 15000 })
    return
  }

  const menuTrigger = firstRow
    .locator('button.dropdown-toggle, button[aria-label*="Action" i], td:last-child button')
    .first()
  if (await menuTrigger.isVisible().catch(() => false)) {
    await menuTrigger.scrollIntoViewIfNeeded()
    await menuTrigger.click()
    await page.waitForTimeout(220)
    const viewItem = page.getByRole('button', { name: /View Details|View/i }).last()
    if (await viewItem.isVisible().catch(() => false)) {
      await viewItem.click()
      await page.waitForURL((u) => new RegExp(`${baseUrl}/\\d+`).test(u.pathname), { timeout: 15000 })
      return
    }
  }

  // Fallback: click primary row cell
  await firstRow.locator('td').first().click()
  await page.waitForURL((u) => new RegExp(`${baseUrl}/\\d+`).test(u.pathname), { timeout: 15000 })
}

async function pickNextMonthDayInDatePicker(page, container, fieldName) {
  const fieldInput = container.locator(`input[name="${fieldName}"]`).first()
  const trigger = fieldInput.locator('xpath=ancestor::div[contains(@class,"form-control")]').first()
  await expect(trigger).toBeVisible({ timeout: 5000 })
  await trigger.scrollIntoViewIfNeeded()
  await trigger.click()

  const popover = page.locator('.custom-calendar-popover').last()
  await expect(popover).toBeVisible({ timeout: 5000 })

  // Move to next month via the right-arrow button in the calendar header (first child div)
  const header = popover.locator('> div').first()
  const nextMonthBtn = header.locator('button').last()
  await expect(nextMonthBtn).toBeVisible({ timeout: 5000 })
  await nextMonthBtn.click()
  await page.waitForTimeout(150)

  const day15 = popover.locator('button.custom-calendar-day-btn:not([disabled])', { hasText: /^15$/ }).first()
  await expect(day15).toBeVisible({ timeout: 5000 })
  await day15.click()
  await expect(popover).toBeHidden({ timeout: 5000 })
}

test.describe.serial('Promotion & Appraisal — all 5 modules (thorough E2E)', () => {
  let context
  let page
  const pageErrors = []
  const apiErrors = []
  const reactWarnings = []
  const cleanupQueue = []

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
        if (
          /cannot be a descendant of <form>|React does not recognize|validateDOMNesting|Invalid DOM property/i.test(
            text
          )
        ) {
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
    if (page && cleanupQueue.length > 0) {
      const headers = await authHeaders(page).catch(() => null)
      if (headers) {
        for (const url of cleanupQueue.reverse()) {
          await page.request.delete(`${API}${url}`, { headers }).catch(() => {})
        }
      }
    }
    if (page && !page.url().includes('/auth/')) {
      await context?.storageState({ path: '.auth/user.json' }).catch(() => {})
    }
    await context?.close()
  })

  test('1. Salary Appraisal Settings: list, guide, model history, Zod v4 month-day check, detail page & modals', async () => {
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${SETTINGS_API}/fetch/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${SETTINGS_API}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/salary-appraisal/company-salary-appraisal-settings')
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)
    await assertNoHorizontalOverflow(page, 'company-salary-appraisal-settings list')

    await verifyGuideButtonOpensPanel(page)
    await openModelHistoryAndClose(page, SETTINGS_API)

    // Create modal Zod v4 month-day validation check (Feb 29 blocked client-side, zero 400 POST)
    const createBtn = page.getByRole('button', { name: /Create/i }).first()
    if (await createBtn.isVisible().catch(() => false)) {
      await createBtn.click()
      const modal = page.locator('.modal.show')
      await expect(modal).toBeVisible()
      expect(await modal.locator('form form').count()).toBe(0)

      await modal.locator('input[name="policy"]').fill('5.00')
      const monthTrigger = modal.locator('div.rhf-dropdown, .form-group', { hasText: /Execution Month/i }).locator('[role="button"], .form-control').first()
      if (await monthTrigger.isVisible().catch(() => false)) {
        await selectDropdownOption(page, monthTrigger, 'February')
        await modal.locator('input[name="date"]').fill('29')
        await modal.getByRole('button', { name: /Create Setting/i }).click()
        await expect(modal.getByText(/between 1 and 28/i).first()).toBeVisible({ timeout: 5000 })
      }

      await modal.locator('.btn-close, button:has-text("Cancel")').first().click()
      await expect(modal).toBeHidden()
    }

    // Open first setting detail page
    const firstRow = page.locator('tbody tr').first()
    const hasDataRow = (await page.locator('tbody tr').count()) > 0 && (await firstRow.locator('td').count()) > 1
    if (hasDataRow) {
      const detailPromise = page.waitForResponse(
        (res) => new RegExp(`${SETTINGS_API}/\\d+/details/`).test(res.url()) && res.request().method() === 'GET'
      )
      await openFirstRowDetail(page, '/salary-appraisal/company-salary-appraisal-settings')
      const detailRes = await detailPromise
      expect(detailRes.status()).toBe(200)
      await page.waitForTimeout(400)
      await assertNoHorizontalOverflow(page, 'company-salary-appraisal-settings detail')
      await verifyGuideButtonOpensPanel(page)

      await expect(page.getByText(/Appraisal Policy & Schedule/i).first()).toBeVisible()
      await expect(page.getByText(/Exempted Employees/i).first()).toBeVisible()

      // Open Edit modal & close cleanly
      await openDetailDropdownAction(page, /^Edit(\s+Record)?$/i)
      const editModal = page.locator('.modal.show')
      await expect(editModal).toBeVisible()
      expect(await editModal.locator('form form').count()).toBe(0)
      await editModal.locator('.btn-close, button:has-text("Cancel")').first().click()
      await expect(editModal).toBeHidden()

      // Open Add Exempt Employees modal & close cleanly
      const addExemptBtn = page.getByRole('button', { name: /Add Exempt Employees/i }).first()
      if (await addExemptBtn.isVisible().catch(() => false)) {
        await addExemptBtn.click()
        const exemptModal = page.locator('.modal.show')
        await expect(exemptModal).toBeVisible()
        expect(await exemptModal.locator('form form').count()).toBe(0)
        await exemptModal.locator('.btn-close, button:has-text("Cancel")').first().click()
        await expect(exemptModal).toBeHidden()
      }

      // Record Audit History
      const recHistPromise = page.waitForResponse(
        (res) => new RegExp(`${SETTINGS_API}/\\d+/history/`).test(res.url()) && res.request().method() === 'GET'
      )
      await openDetailDropdownAction(page, /Record Audit History|Audit History|History/i)
      const recHistRes = await recHistPromise
      expect(recHistRes.status()).toBe(200)
      const histModal = page.locator('.modal.show')
      await expect(histModal).toBeVisible()
      await histModal.locator('.btn-close, button:has-text("Close")').first().click()
      await expect(histModal).toBeHidden()
    }
  })

  test('2. My Salary Increment Requests: list, guide, no dead history button, Create modal calc & validation, detail page', async () => {
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${SELF_INCREMENT_API}/fetch/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${SELF_INCREMENT_API}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/salary-appraisal/employee-salary-increment-request')
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)
    await assertNoHorizontalOverflow(page, 'employee-salary-increment-request list')
    await verifyGuideButtonOpensPanel(page)

    // P0 regression check: backend has no model-history endpoint -> no History button in toolbar
    expect(
      await page.getByRole('button', { name: /Feature Audit History|Model History|^History$/i }).count()
    ).toBe(0)

    // Create modal check (current-salary fetch + percentage calc + Zod v4 blank check)
    const createBtn = page.getByRole('button', { name: /Create|New Increment/i }).first()
    if (await createBtn.isVisible().catch(() => false)) {
      const currentSalPromise = page.waitForResponse(
        (res) => res.url().includes(`${SELF_INCREMENT_API}/current-salary/`) && res.request().method() === 'GET'
      )
      await createBtn.click()
      const currentSalRes = await currentSalPromise
      expect(currentSalRes.status()).toBe(200)

      const modal = page.locator('.modal.show')
      await expect(modal).toBeVisible()
      expect(await modal.locator('form form').count()).toBe(0)

      // Blank submit triggers Zod validation without hitting API
      await modal.getByRole('button', { name: /Submit Request/i }).click()
      await expect(modal.getByText(/Final salary is required/i).first()).toBeVisible({ timeout: 5000 })

      // The percentage is worked out from the final salary
      const { current_salary: currentSalary } = await currentSalRes.json()
      await modal.locator('input[name="final_amount"]').fill((Number(currentSalary) * 1.1).toFixed(2))
      await expect(modal.getByText(/\(10\.00%\)/)).toBeVisible()
      await expect(modal.getByText(/Justification & Remarks/i)).toHaveCount(0)

      await modal.locator('.btn-close, button:has-text("Cancel")').first().click()
      await expect(modal).toBeHidden()
    }

    // Open first detail page if rows exist
    const firstRow = page.locator('tbody tr').first()
    const hasDataRow = (await page.locator('tbody tr').count()) > 0 && (await firstRow.locator('td').count()) > 1
    if (hasDataRow) {
      const detailPromise = page.waitForResponse(
        (res) => new RegExp(`${SELF_INCREMENT_API}/\\d+/details/`).test(res.url()) && res.request().method() === 'GET'
      )
      await openFirstRowDetail(page, '/salary-appraisal/employee-salary-increment-request')
      const detailRes = await detailPromise
      expect(detailRes.status()).toBe(200)
      await page.waitForTimeout(400)
      await assertNoHorizontalOverflow(page, 'employee-salary-increment-request detail')
      await verifyGuideButtonOpensPanel(page)

      await expect(page.getByText(/Employee Overview/i).first()).toBeVisible()
      await expect(page.getByText(/Assignment Comparison/i).first()).toBeVisible()

      // P0 regression check: backend has no history endpoint -> no History action on detail page
      expect(
        await page.getByRole('button', { name: /Record Audit History|Audit History/i }).count()
      ).toBe(0)
    }
  })

  test('3. Employee Salary Increment Management: list, guide, model history, Create modal lookup, detail page & history', async () => {
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${MGMT_INCREMENT_API}/fetch/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${MGMT_INCREMENT_API}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/salary-appraisal/employee-salary-increment-management')
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)
    await assertNoHorizontalOverflow(page, 'employee-salary-increment-management list')
    await verifyGuideButtonOpensPanel(page)
    await openModelHistoryAndClose(page, MGMT_INCREMENT_API)

    // Create modal check
    const createBtn = page.getByRole('button', { name: /Create|New Increment/i }).first()
    if (await createBtn.isVisible().catch(() => false)) {
      await createBtn.click()
      const modal = page.locator('.modal.show')
      await expect(modal).toBeVisible()
      expect(await modal.locator('form form').count()).toBe(0)
      await modal.locator('.btn-close, button:has-text("Cancel")').first().click()
      await expect(modal).toBeHidden()
    }

    // Open first detail page if rows exist
    const firstRow = page.locator('tbody tr').first()
    const hasDataRow = (await page.locator('tbody tr').count()) > 0 && (await firstRow.locator('td').count()) > 1
    if (hasDataRow) {
      const detailPromise = page.waitForResponse(
        (res) => new RegExp(`${MGMT_INCREMENT_API}/\\d+/details/`).test(res.url()) && res.request().method() === 'GET'
      )
      await openFirstRowDetail(page, '/salary-appraisal/employee-salary-increment-management')
      const detailRes = await detailPromise
      expect(detailRes.status()).toBe(200)
      await page.waitForTimeout(400)
      await assertNoHorizontalOverflow(page, 'employee-salary-increment-management detail')
      await verifyGuideButtonOpensPanel(page)

      await expect(page.getByText(/Employee Profile/i).first()).toBeVisible()
      await expect(page.getByText(/Assignment Progression Comparison/i).first()).toBeVisible()

      const recHistPromise = page.waitForResponse(
        (res) => new RegExp(`${MGMT_INCREMENT_API}/\\d+/history/`).test(res.url()) && res.request().method() === 'GET'
      )
      await openDetailDropdownAction(page, /Record Audit History|Audit History|History/i)
      const recHistRes = await recHistPromise
      expect(recHistRes.status()).toBe(200)
      const histModal = page.locator('.modal.show')
      await expect(histModal).toBeVisible()
      await histModal.locator('.btn-close, button:has-text("Close")').first().click()
      await expect(histModal).toBeHidden()
    }
  })

  test('4. Employee Promotion & Appraisals: list, guide, model history, full Create -> Detail (Scheduled, no Approve/Reject) -> Edit -> History -> Delete', async () => {
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${HR_APPRAISAL_API}/fetch/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${HR_APPRAISAL_API}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/salary-appraisal/hr-salary-appraisal')
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)
    await assertNoHorizontalOverflow(page, 'hr-salary-appraisal list')
    await verifyGuideButtonOpensPanel(page)
    await openModelHistoryAndClose(page, HR_APPRAISAL_API)

    // Create a scheduled HR Salary Appraisal (salary_change with future effective_from)
    await page.getByRole('button', { name: /Create|New Promotion/i }).first().click()
    const modal = page.locator('.modal.show')
    await expect(modal).toBeVisible()
    expect(await modal.locator('form form').count()).toBe(0)

    const empTrigger = modal.getByText(/Select Employee/i).first()
    const currentSalPromise = page.waitForResponse(
      (res) => res.url().includes(`${HR_APPRAISAL_API}/current-salary/`) && res.request().method() === 'GET'
    )
    await selectDropdownOption(page, empTrigger)
    const currentSalRes = await currentSalPromise
    expect(currentSalRes.status()).toBe(200)
    const currentSalJson = await currentSalRes.json()
    const baseSalary = Number(
      currentSalJson?.custom_base_salary ??
        currentSalJson?.base_salary ??
        currentSalJson?.salary_structure?.base_salary ??
        50000
    )
    const targetSalary = (baseSalary + 1000).toFixed(2)
    const updatedSalary = (baseSalary + 1500).toFixed(2)

    await modal.locator('input[name="final_salary"]').fill(targetSalary)
    await pickNextMonthDayInDatePicker(page, modal, 'effective_from')

    const createPromise = page.waitForResponse(
      (res) => res.url().includes(`${HR_APPRAISAL_API}/create/`) && res.request().method() === 'POST'
    )
    await modal.getByRole('button', { name: /^(Create|Save as Draft)$/i }).click()
    const createRes = await createPromise
    expect(createRes.status()).toBe(201)
    const created = await createRes.json()
    expect(created?.id).toBeTruthy()
    const deletePath = `${HR_APPRAISAL_API}/${created.id}/delete/`
    cleanupQueue.push(deletePath)
    await expect(modal).toBeHidden({ timeout: 10000 })

    // Navigate directly to created appraisal detail page
    const detailPromise = page.waitForResponse(
      (res) => res.url().includes(`${HR_APPRAISAL_API}/${created.id}/details/`) && res.request().method() === 'GET'
    )
    await page.goto(`/salary-appraisal/hr-salary-appraisal/${created.id}`)
    const detailRes = await detailPromise
    expect(detailRes.status()).toBe(200)
    await page.waitForTimeout(400)
    await assertNoHorizontalOverflow(page, 'hr-salary-appraisal detail')
    await verifyGuideButtonOpensPanel(page)

    // P0 regression check: manual HR appraisal displays Draft/Scheduled (not Pending) & hides Approve/Reject
    await expect(page.getByText(/Scheduled|Draft/i).first()).toBeVisible()
    await expect(page.getByText(/Position & Structure Transition Comparison/i).first()).toBeVisible()
    expect(await page.getByRole('button', { name: /^Approve$/i }).count()).toBe(0)
    expect(await page.getByRole('button', { name: /^Reject$/i }).count()).toBe(0)

    // Edit created scheduled appraisal
    await openDetailDropdownAction(page, /^Edit(\s+Record)?$/i)
    const editModal = page.locator('.modal.show')
    await expect(editModal).toBeVisible()
    expect(await editModal.locator('form form').count()).toBe(0)
    await editModal.locator('input[name="final_salary"]').fill(updatedSalary)

    const updatePromise = page.waitForResponse(
      (res) => res.url().includes(`${HR_APPRAISAL_API}/${created.id}/update/`) && res.request().method() === 'PATCH'
    )
    await editModal.getByRole('button', { name: /Save Changes/i }).click()
    const updateRes = await updatePromise
    expect(updateRes.status()).toBe(200)
    await expect(editModal).toBeHidden({ timeout: 10000 })

    // Record Audit History
    const recHistPromise = page.waitForResponse(
      (res) => res.url().includes(`${HR_APPRAISAL_API}/${created.id}/history/`) && res.request().method() === 'GET'
    )
    await openDetailDropdownAction(page, /Record Audit History|Audit History|History/i)
    const recHistRes = await recHistPromise
    expect(recHistRes.status()).toBe(200)
    const histModal = page.locator('.modal.show')
    await expect(histModal).toBeVisible()
    await histModal.locator('.btn-close, button:has-text("Close")').first().click()
    await expect(histModal).toBeHidden()

    // Delete created appraisal (and verify clean redirect with zero 404 phantom refetch!)
    await openDetailDropdownAction(page, /^Delete(\s+Record)?$/i)
    const confirmModal = page.locator('.modal.show')
    await expect(confirmModal).toBeVisible()

    const deletePromise = page.waitForResponse(
      (res) => res.url().includes(deletePath) && res.request().method() === 'DELETE'
    )
    await confirmModal.getByRole('button', { name: /Delete|Confirm/i }).last().click()
    const deleteRes = await deletePromise
    expect(deleteRes.status()).toBe(200)

    // Remove from fallback cleanupQueue since UI delete succeeded
    const idx = cleanupQueue.indexOf(deletePath)
    if (idx >= 0) cleanupQueue.splice(idx, 1)

    await page.waitForURL((u) => u.pathname === '/salary-appraisal/hr-salary-appraisal', { timeout: 15000 })
    await page.waitForTimeout(500)
  })

  test('5. Automated Salary Appraisals: list, guide, model history, detail page, transition card & history', async () => {
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${AUTO_APPRAISAL_API}/fetch/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${AUTO_APPRAISAL_API}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/salary-appraisal/automated-salary-appraisal')
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)
    await assertNoHorizontalOverflow(page, 'automated-salary-appraisal list')
    await verifyGuideButtonOpensPanel(page)
    await openModelHistoryAndClose(page, AUTO_APPRAISAL_API)

    const firstRow = page.locator('tbody tr').first()
    const hasDataRow = (await page.locator('tbody tr').count()) > 0 && (await firstRow.locator('td').count()) > 1
    if (hasDataRow) {
      const detailPromise = page.waitForResponse(
        (res) => new RegExp(`${AUTO_APPRAISAL_API}/\\d+/details/`).test(res.url()) && res.request().method() === 'GET'
      )
      await openFirstRowDetail(page, '/salary-appraisal/automated-salary-appraisal')
      const detailRes = await detailPromise
      expect(detailRes.status()).toBe(200)
      await page.waitForTimeout(400)
      await assertNoHorizontalOverflow(page, 'automated-salary-appraisal detail')
      await verifyGuideButtonOpensPanel(page)

      await expect(page.getByText(/Appraisal & Financial Highlights/i).first()).toBeVisible()
      await expect(page.getByText(/Position & Structure Transition Comparison/i).first()).toBeVisible()

      // If this record is Pending, verify Approve modal Zod v4 zero check (without mutating seed data)
      const approveBtn = page.getByRole('button', { name: /^Approve$/i }).first()
      if (await approveBtn.isVisible().catch(() => false)) {
        await approveBtn.click()
        const approveModal = page.locator('.modal.show')
        await expect(approveModal).toBeVisible()
        expect(await approveModal.locator('form form').count()).toBe(0)
        await approveModal.locator('input[name="change_by"]').fill('0')
        await approveModal.getByRole('button', { name: /Approve & Apply/i }).click()
        await expect(approveModal.getByText(/greater than 0%/i).first()).toBeVisible({ timeout: 5000 })
        await approveModal.locator('.btn-close, button:has-text("Cancel")').first().click()
        await expect(approveModal).toBeHidden()
      }

      const recHistPromise = page.waitForResponse(
        (res) => new RegExp(`${AUTO_APPRAISAL_API}/\\d+/history/`).test(res.url()) && res.request().method() === 'GET'
      )
      await openDetailDropdownAction(page, /Record Audit History|Audit History|History/i)
      const recHistRes = await recHistPromise
      expect(recHistRes.status()).toBe(200)
      const histModal = page.locator('.modal.show')
      await expect(histModal).toBeVisible()
      await histModal.locator('.btn-close, button:has-text("Close")').first().click()
      await expect(histModal).toBeHidden()
    }
  })

  test('6. Strict hygiene gate: zero page errors, zero 4xx/5xx API errors, zero React DOM warnings', async () => {
    expect(pageErrors, `Page errors: ${pageErrors.join(' | ')}`).toEqual([])
    expect(apiErrors, `API 4xx/5xx errors: ${apiErrors.join(' | ')}`).toEqual([])
    expect(reactWarnings, `React DOM warnings: ${reactWarnings.join(' | ')}`).toEqual([])
  })
})
