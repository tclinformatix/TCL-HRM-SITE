/**
 * Salary Modules — comprehensive E2E + API + Responsive + Zero-Warning spec.
 *
 * Uses a single shared browser context (`test.describe.serial`) so HttpOnly
 * refresh-cookie rotation and `sessionStorage` access tokens stay in sync.
 *
 * Covers all 6 Salary sidebar modules:
 * 1. Salary Grades (`/salary/salary-grades`) — list, guide, model history,
 *    blank-number Zod v4 validation, Create -> Details modal (Close-only) -> Edit -> Clone -> Delete.
 * 2. Salary Allowance Types (`/salary/salary-allowance-type`) — list, guide, model history,
 *    blank-number Zod v4 validation, Create -> Details modal -> Edit -> Delete.
 * 3. Salary Deduction Types (`/salary/salary-deduction-type`) — list, guide, model history,
 *    blank-number validation + optional cap, Create -> Details modal -> Edit -> Delete.
 * 4. Bonus Types (`/salary/bonus-types`) — list, guide, model history,
 *    Create -> Details modal -> Edit -> Delete.
 * 5. Salary Structures (`/salary/salary-structures` + `[id]`) — list, guide, Show Analytics,
 *    Compare Structures, Create (with `/ month` suffix) -> Detail page -> Salary Breakdown ->
 *    Validate Structure -> Edit -> Record History -> Delete (zero phantom refetch).
 * 6. Bonus Records (`/salary/bonus-records` + `[id]`) — single Bulk dropdown (no duplicate),
 *    guide, model history, Create modal live `calculate-amount/` breakdown, Detail page single KPI
 *    strip (no duplicate KPI cards), Detail guide.
 * 7. Strict Hygiene Gate — zero page errors, zero 4xx/5xx API errors, zero React DOM/nesting
 *    warnings, and zero horizontal overflow across Desktop, Tablet, and Mobile viewports.
 */
import { expect, test } from '@playwright/test'
import { API, authHeaders } from '../helpers/auth'

const GRADES_API = '/api/service_payroll/salary-grades'
const ALLOWANCES_API = '/api/service_payroll/allowance-types'
const DEDUCTIONS_API = '/api/service_payroll/deduction-types'
const BONUS_TYPES_API = '/api/service_payroll/bonus-types'
const STRUCTURES_API = '/api/service_payroll/salary-structures'
const BONUS_RECORDS_API = '/api/service_payroll/bonus-records'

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

async function searchAndOpenRowAction(page, searchTerm, actionRegex) {
  const searchInput = page.locator('input.table-search-input').first()
  if (await searchInput.isVisible().catch(() => false)) {
    await searchInput.fill(searchTerm)
    await page.waitForTimeout(700)
  }
  const row = page.locator('tbody tr', { hasText: searchTerm }).first()
  await expect(row).toBeVisible({ timeout: 12000 })

  const directBtn = row.getByRole('button', { name: actionRegex }).first()
  if (await directBtn.isVisible().catch(() => false)) {
    await directBtn.click()
    return
  }

  const menuTrigger = row.locator('button.dropdown-toggle, button[aria-label*="Action" i], td:last-child button').first()
  await expect(menuTrigger).toBeVisible({ timeout: 5000 })
  await menuTrigger.scrollIntoViewIfNeeded()
  await menuTrigger.click()
  await page.waitForTimeout(220)
  const item = page.getByRole('button', { name: actionRegex }).last()
  await expect(item).toBeVisible({ timeout: 5000 })
  await item.click()
}

test.describe.serial('Salary — all 6 modules (thorough E2E)', () => {
  test.describe.configure({ timeout: 120_000 })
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

  test('1. Salary Grades: list, guide, model history, Zod v4 blank check, Create -> Details -> Edit -> Clone -> Delete', async () => {
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${GRADES_API}/fetch-all/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${GRADES_API}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/salary/salary-grades')
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)
    await assertNoHorizontalOverflow(page, 'salary-grades list')

    await verifyGuideButtonOpensPanel(page)
    await openModelHistoryAndClose(page, GRADES_API)

    // Open Create modal
    await page.getByRole('button', { name: /Create/i }).first().click()
    const modal = page.locator('.modal.show')
    await expect(modal).toBeVisible()
    expect(await modal.locator('form form').count()).toBe(0)

    const companyTrigger = modal.getByText(/Select Company/i).first()
    if (await companyTrigger.isVisible().catch(() => false)) {
      await selectFirstDropdownOption(page, companyTrigger)
    }

    const gradeName = `E2E Grade ${String(Date.now()).slice(-6)}`
    await modal.locator('input[name="grade_name"]').fill(gradeName)

    // Blank min_salary / max_salary must be rejected by Zod v4 (not coerced to 0)
    await modal.getByRole('button', { name: /Create Salary Grade/i }).click()
    await expect(modal.getByText(/valid number/i).first()).toBeVisible({ timeout: 5000 })

    // Fill valid salary band and create
    await modal.locator('input[name="min_salary"]').fill('40000')
    await modal.locator('input[name="max_salary"]').fill('65000')
    await modal.locator('textarea[name="description"]').fill('Playwright E2E temporary grade')

    const createPromise = page.waitForResponse(
      (res) => res.url().includes(`${GRADES_API}/create/`) && res.request().method() === 'POST'
    )
    await modal.getByRole('button', { name: /Create Salary Grade/i }).click()
    const createRes = await createPromise
    expect(createRes.status()).toBeLessThan(300)
    const created = await createRes.json()
    const gradeId = created?.id || created?.data?.id
    expect(gradeId).toBeTruthy()
    cleanupQueue.push(`${GRADES_API}/${gradeId}/delete/`)
    await expect(modal).toBeHidden({ timeout: 10000 })

    // Quick-View Details modal (must have Close only, no bogus Submit)
    await searchAndOpenRowAction(page, gradeName, /View|Details/i)
    const detailsModal = page.locator('.modal.show')
    await expect(detailsModal).toBeVisible()
    await expect(detailsModal).toContainText(gradeName)
    await expect(detailsModal.locator('.modal-footer button[type="submit"]')).toHaveCount(0)
    await detailsModal.locator('.modal-footer button', { hasText: /Close/i }).first().click()
    await expect(detailsModal).toBeHidden()

    // Edit Salary Grade
    await searchAndOpenRowAction(page, gradeName, /Edit/i)
    const editModal = page.locator('.modal.show')
    await expect(editModal).toBeVisible()
    const updatedName = `${gradeName} Edited`
    await editModal.locator('input[name="grade_name"]').fill(updatedName)
    await editModal.locator('input[name="max_salary"]').fill('75000')
    const updatePromise = page.waitForResponse(
      (res) => res.url().includes(`${GRADES_API}/${gradeId}/update/`) && res.request().method() === 'PATCH'
    )
    await editModal.getByRole('button', { name: /Save Changes/i }).click()
    const updateRes = await updatePromise
    expect(updateRes.status()).toBe(200)
    await expect(editModal).toBeHidden({ timeout: 10000 })

    // Clone Salary Grade and clean up the clone
    await searchAndOpenRowAction(page, updatedName, /Clone/i)
    const cloneModal = page.locator('.modal.show')
    await expect(cloneModal).toBeVisible()
    const clonePromise = page.waitForResponse(
      (res) => res.url().includes(`${GRADES_API}/${gradeId}/clone/`) && res.request().method() === 'POST'
    )
    await cloneModal.getByRole('button', { name: /Clone Grade/i }).click()
    const cloneRes = await clonePromise
    expect(cloneRes.status()).toBeLessThan(300)
    const cloned = await cloneRes.json()
    const clonedId = cloned?.id || cloned?.data?.id
    if (clonedId) {
      const headers = await authHeaders(page)
      const delClone = await page.request.delete(`${API}${GRADES_API}/${clonedId}/delete/`, { headers })
      expect(delClone.status()).toBeLessThan(300)
    }
    await expect(cloneModal).toBeHidden({ timeout: 10000 })

    // Clear search so the table refetches without the API-deleted clone row before UI delete
    const searchInput = page.locator('input.table-search-input').first()
    if (await searchInput.isVisible().catch(() => false)) {
      await searchInput.fill('')
      await page.waitForTimeout(700)
    }

    // Delete created grade through UI
    await searchAndOpenRowAction(page, updatedName, /Delete/i)
    const delModal = page.locator('.modal.show')
    await expect(delModal).toBeVisible()
    const delPromise = page.waitForResponse(
      (res) => res.url().includes(`${GRADES_API}/${gradeId}/delete/`) && res.request().method() === 'DELETE'
    )
    await delModal.getByRole('button', { name: /Delete|Confirm/i }).last().click()
    const delRes = await delPromise
    expect(delRes.status()).toBeLessThan(300)
    await expect(delModal).toBeHidden({ timeout: 10000 })
    cleanupQueue.pop()
  })

  test('2. Salary Allowance Types: list, guide, model history, Zod v4 validation, Create -> Details -> Edit -> Delete', async () => {
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${ALLOWANCES_API}/fetch-all/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${ALLOWANCES_API}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/salary/salary-allowance-type')
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)
    await assertNoHorizontalOverflow(page, 'salary-allowance-type list')

    await verifyGuideButtonOpensPanel(page)
    await openModelHistoryAndClose(page, ALLOWANCES_API)

    await page.getByRole('button', { name: /Create/i }).first().click()
    const modal = page.locator('.modal.show')
    await expect(modal).toBeVisible()
    expect(await modal.locator('form form').count()).toBe(0)

    const companyTrigger = modal.getByText(/Select Company/i).first()
    if (await companyTrigger.isVisible().catch(() => false)) {
      await selectFirstDropdownOption(page, companyTrigger)
    }

    const allowanceName = `E2E Allowance ${String(Date.now()).slice(-6)}`
    await modal.locator('input[name="allowance_name"]').fill(allowanceName)

    // Blank default_amount must be rejected by Zod v4
    await modal.getByRole('button', { name: /Create Allowance/i }).click()
    await expect(modal.getByText(/valid number/i).first()).toBeVisible({ timeout: 5000 })

    await modal.locator('input[name="default_amount"]').fill('3500')
    const createPromise = page.waitForResponse(
      (res) => res.url().includes(`${ALLOWANCES_API}/create/`) && res.request().method() === 'POST'
    )
    await modal.getByRole('button', { name: /Create Allowance/i }).click()
    const createRes = await createPromise
    expect(createRes.status()).toBeLessThan(300)
    const created = await createRes.json()
    const allowanceId = created?.id || created?.data?.id
    expect(allowanceId).toBeTruthy()
    cleanupQueue.push(`${ALLOWANCES_API}/${allowanceId}/delete/`)
    await expect(modal).toBeHidden({ timeout: 10000 })

    // Details modal
    await searchAndOpenRowAction(page, allowanceName, /View|Details/i)
    const detailsModal = page.locator('.modal.show')
    await expect(detailsModal).toBeVisible()
    await expect(detailsModal).toContainText(allowanceName)
    await expect(detailsModal.locator('.modal-footer button[type="submit"]')).toHaveCount(0)
    await detailsModal.locator('.modal-footer button', { hasText: /Close/i }).first().click()
    await expect(detailsModal).toBeHidden()

    // Edit
    await searchAndOpenRowAction(page, allowanceName, /Edit/i)
    const editModal = page.locator('.modal.show')
    await expect(editModal).toBeVisible()
    await editModal.locator('input[name="default_amount"]').fill('4200')
    const updatePromise = page.waitForResponse(
      (res) => res.url().includes(`${ALLOWANCES_API}/${allowanceId}/update/`) && res.request().method() === 'PATCH'
    )
    await editModal.getByRole('button', { name: /Save Changes/i }).click()
    expect((await updatePromise).status()).toBe(200)
    await expect(editModal).toBeHidden({ timeout: 10000 })

    // Delete
    await searchAndOpenRowAction(page, allowanceName, /Delete/i)
    const delModal = page.locator('.modal.show')
    await expect(delModal).toBeVisible()
    const delPromise = page.waitForResponse(
      (res) => res.url().includes(`${ALLOWANCES_API}/${allowanceId}/delete/`) && res.request().method() === 'DELETE'
    )
    await delModal.getByRole('button', { name: /Delete|Confirm/i }).last().click()
    expect((await delPromise).status()).toBeLessThan(300)
    await expect(delModal).toBeHidden({ timeout: 10000 })
    cleanupQueue.pop()
  })

  test('3. Salary Deduction Types: list, guide, model history, Zod v4 validation, Create -> Details -> Edit -> Delete', async () => {
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${DEDUCTIONS_API}/fetch-all/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${DEDUCTIONS_API}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/salary/salary-deduction-type')
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)
    await assertNoHorizontalOverflow(page, 'salary-deduction-type list')

    await verifyGuideButtonOpensPanel(page)
    await openModelHistoryAndClose(page, DEDUCTIONS_API)

    await page.getByRole('button', { name: /Create/i }).first().click()
    const modal = page.locator('.modal.show')
    await expect(modal).toBeVisible()
    expect(await modal.locator('form form').count()).toBe(0)

    const companyTrigger = modal.getByText(/Select Company/i).first()
    if (await companyTrigger.isVisible().catch(() => false)) {
      await selectFirstDropdownOption(page, companyTrigger)
    }

    const deductionName = `E2E Deduction ${String(Date.now()).slice(-6)}`
    await modal.locator('input[name="deduction_name"]').fill(deductionName)

    // Blank default_amount rejected
    await modal.getByRole('button', { name: /Create Deduction/i }).click()
    await expect(modal.getByText(/valid number/i).first()).toBeVisible({ timeout: 5000 })

    // Leave optional max_deduction_amount blank to verify null normalization
    await modal.locator('input[name="default_amount"]').fill('1200')
    const createPromise = page.waitForResponse(
      (res) => res.url().includes(`${DEDUCTIONS_API}/create/`) && res.request().method() === 'POST'
    )
    await modal.getByRole('button', { name: /Create Deduction/i }).click()
    const createRes = await createPromise
    expect(createRes.status()).toBeLessThan(300)
    const created = await createRes.json()
    const deductionId = created?.id || created?.data?.id
    expect(deductionId).toBeTruthy()
    cleanupQueue.push(`${DEDUCTIONS_API}/${deductionId}/delete/`)
    await expect(modal).toBeHidden({ timeout: 10000 })

    // Details modal
    await searchAndOpenRowAction(page, deductionName, /View|Details/i)
    const detailsModal = page.locator('.modal.show')
    await expect(detailsModal).toBeVisible()
    await expect(detailsModal).toContainText(deductionName)
    await expect(detailsModal.locator('.modal-footer button[type="submit"]')).toHaveCount(0)
    await detailsModal.locator('.modal-footer button', { hasText: /Close/i }).first().click()
    await expect(detailsModal).toBeHidden()

    // Edit
    await searchAndOpenRowAction(page, deductionName, /Edit/i)
    const editModal = page.locator('.modal.show')
    await expect(editModal).toBeVisible()
    await editModal.locator('input[name="default_amount"]').fill('1500')
    const updatePromise = page.waitForResponse(
      (res) => res.url().includes(`${DEDUCTIONS_API}/${deductionId}/update/`) && res.request().method() === 'PATCH'
    )
    await editModal.getByRole('button', { name: /Save Changes/i }).click()
    expect((await updatePromise).status()).toBe(200)
    await expect(editModal).toBeHidden({ timeout: 10000 })

    // Delete
    await searchAndOpenRowAction(page, deductionName, /Delete/i)
    const delModal = page.locator('.modal.show')
    await expect(delModal).toBeVisible()
    const delPromise = page.waitForResponse(
      (res) => res.url().includes(`${DEDUCTIONS_API}/${deductionId}/delete/`) && res.request().method() === 'DELETE'
    )
    await delModal.getByRole('button', { name: /Delete|Confirm/i }).last().click()
    expect((await delPromise).status()).toBeLessThan(300)
    await expect(delModal).toBeHidden({ timeout: 10000 })
    cleanupQueue.pop()
  })

  test('4. Bonus Types: list, guide, model history, Create -> Details -> Edit -> Delete', async () => {
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${BONUS_TYPES_API}/fetch-all/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${BONUS_TYPES_API}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/salary/bonus-types')
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)
    await assertNoHorizontalOverflow(page, 'bonus-types list')

    await verifyGuideButtonOpensPanel(page)
    await openModelHistoryAndClose(page, BONUS_TYPES_API)

    await page.getByRole('button', { name: /Create/i }).first().click()
    const modal = page.locator('.modal.show')
    await expect(modal).toBeVisible()
    expect(await modal.locator('form form').count()).toBe(0)

    const companyTrigger = modal.getByText(/Select Company/i).first()
    if (await companyTrigger.isVisible().catch(() => false)) {
      await selectFirstDropdownOption(page, companyTrigger)
    }

    const bonusTypeName = `E2E Bonus ${String(Date.now()).slice(-6)}`
    await modal.locator('input[name="bonus_name"]').fill(bonusTypeName)
    await modal.locator('input[name="default_amount"]').fill('8000')

    const createPromise = page.waitForResponse(
      (res) => res.url().includes(`${BONUS_TYPES_API}/create/`) && res.request().method() === 'POST'
    )
    await modal.getByRole('button', { name: /Create Bonus Type/i }).click()
    const createRes = await createPromise
    expect(createRes.status()).toBeLessThan(300)
    const created = await createRes.json()
    const bonusTypeId = created?.id || created?.data?.id
    expect(bonusTypeId).toBeTruthy()
    cleanupQueue.push(`${BONUS_TYPES_API}/${bonusTypeId}/delete/`)
    await expect(modal).toBeHidden({ timeout: 10000 })

    // Details modal
    await searchAndOpenRowAction(page, bonusTypeName, /View|Details/i)
    const detailsModal = page.locator('.modal.show')
    await expect(detailsModal).toBeVisible()
    await expect(detailsModal).toContainText(bonusTypeName)
    await expect(detailsModal.locator('.modal-footer button[type="submit"]')).toHaveCount(0)
    await detailsModal.locator('.modal-footer button', { hasText: /Close/i }).first().click()
    await expect(detailsModal).toBeHidden()

    // Edit
    await searchAndOpenRowAction(page, bonusTypeName, /Edit/i)
    const editModal = page.locator('.modal.show')
    await expect(editModal).toBeVisible()
    await editModal.locator('input[name="default_amount"]').fill('9500')
    const updatePromise = page.waitForResponse(
      (res) => res.url().includes(`${BONUS_TYPES_API}/${bonusTypeId}/update/`) && res.request().method() === 'PATCH'
    )
    await editModal.getByRole('button', { name: /Save Changes/i }).click()
    expect((await updatePromise).status()).toBe(200)
    await expect(editModal).toBeHidden({ timeout: 10000 })

    // Delete
    await searchAndOpenRowAction(page, bonusTypeName, /Delete/i)
    const delModal = page.locator('.modal.show')
    await expect(delModal).toBeVisible()
    const delPromise = page.waitForResponse(
      (res) => res.url().includes(`${BONUS_TYPES_API}/${bonusTypeId}/delete/`) && res.request().method() === 'DELETE'
    )
    await delModal.getByRole('button', { name: /Delete|Confirm/i }).last().click()
    expect((await delPromise).status()).toBeLessThan(300)
    await expect(delModal).toBeHidden({ timeout: 10000 })
    cleanupQueue.pop()
  })

  test('5. Salary Structures: analytics, compare, Create -> Detail -> Breakdown -> Validate -> Edit -> History -> Delete', async () => {
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${STRUCTURES_API}/fetch-all/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${STRUCTURES_API}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/salary/salary-structures')
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)
    await assertNoHorizontalOverflow(page, 'salary-structures list')

    await verifyGuideButtonOpensPanel(page)
    await openModelHistoryAndClose(page, STRUCTURES_API)

    // Toggle Show Analytics
    const analyticsBtn = page.getByRole('button', { name: /Show Analytics|Analytics/i }).first()
    if (await analyticsBtn.isVisible().catch(() => false)) {
      await analyticsBtn.click()
      await expect(page.getByText(/Total Structures/i).first()).toBeVisible({ timeout: 8000 })
      await assertNoHorizontalOverflow(page, 'salary-structures analytics open')
      await analyticsBtn.click()
    }

    // Create Salary Structure
    await page.getByRole('button', { name: /Create/i }).first().click()
    const modal = page.locator('.modal.show')
    await expect(modal).toBeVisible()
    expect(await modal.locator('form form').count()).toBe(0)

    // Verify RHFCurrencyInput suffixText renders cleanly without DOM warning
    await expect(modal.getByText('/ month')).toBeVisible()

    const companyTrigger = modal.getByText(/Select Company/i).first()
    if (await companyTrigger.isVisible().catch(() => false)) {
      await selectFirstDropdownOption(page, companyTrigger)
    }

    // Wait for cascading salary grades lookup to populate and select first grade
    const gradeTrigger = modal.getByText(/Select Salary Grade/i).first()
    const gradeLabel = await selectFirstDropdownOption(page, gradeTrigger)

    // Parse grade min salary from label e.g. "Grade A (৳40,000.00 - ৳65,000.00)" so base_salary fits the grade band
    const nums = [...gradeLabel.matchAll(/([\d,]+(?:\.\d+)?)/g)]
      .map((m) => Number(m[1].replace(/,/g, '')))
      .filter((n) => Number.isFinite(n) && n > 0)
    const validBaseSalary = nums.length >= 2 ? Math.round((nums[0] + nums[1]) / 2) : nums[0] || 25000

    const structName = `E2E Structure ${String(Date.now()).slice(-6)}`
    await modal.locator('input[name="structure_name"]').fill(structName)
    await modal.locator('input[name="base_salary"]').fill(String(validBaseSalary))
    await modal.locator('textarea[name="description"]').fill('Playwright E2E temporary structure')

    const createPromise = page.waitForResponse(
      (res) => res.url().includes(`${STRUCTURES_API}/create/`) && res.request().method() === 'POST'
    )
    await modal.getByRole('button', { name: /Create Structure/i }).click()
    const createRes = await createPromise
    expect(createRes.status()).toBeLessThan(300)
    const created = await createRes.json()
    const structureId = created?.id || created?.data?.id
    expect(structureId).toBeTruthy()
    cleanupQueue.push(`${STRUCTURES_API}/${structureId}/delete/`)

    // Navigates to details page
    await page.waitForURL(new RegExp(`/salary/salary-structures/${structureId}`), { timeout: 15000 })
    await expect(page.getByText(structName).first()).toBeVisible({ timeout: 10000 })
    await assertNoHorizontalOverflow(page, 'salary-structures detail')
    await verifyGuideButtonOpensPanel(page)

    // Salary Breakdown modal
    const breakdownPromise = page.waitForResponse(
      (res) =>
        res.url().includes(`${STRUCTURES_API}/${structureId}/breakdown/`) &&
        res.request().method() === 'GET'
    )
    await page.getByRole('button', { name: /Salary Breakdown/i }).first().click()
    expect((await breakdownPromise).status()).toBe(200)
    const breakdownModal = page.locator('.modal.show')
    await expect(breakdownModal).toBeVisible()
    await expect(breakdownModal.getByText(/Estimated Net Salary/i)).toBeVisible()
    await breakdownModal.locator('.modal-footer button', { hasText: /Close/i }).first().click()
    await expect(breakdownModal).toBeHidden()

    // Validate Structure modal
    const validatePromise = page.waitForResponse(
      (res) =>
        res.url().includes(`${STRUCTURES_API}/${structureId}/validate/`) &&
        res.request().method() === 'GET'
    )
    await openDetailDropdownAction(page, /Validate Structure/i)
    expect((await validatePromise).status()).toBe(200)
    const validateModal = page.locator('.modal.show')
    await expect(validateModal).toBeVisible()
    await validateModal.locator('.modal-footer button', { hasText: /Close/i }).first().click()
    await expect(validateModal).toBeHidden()

    // Edit Structure (PATCH only — verify no 405 PUT)
    await openDetailDropdownAction(page, /Edit Structure/i)
    const editModal = page.locator('.modal.show')
    await expect(editModal).toBeVisible()
    await editModal.locator('textarea[name="description"]').fill('Updated via Playwright E2E')
    const updatePromise = page.waitForResponse(
      (res) =>
        res.url().includes(`${STRUCTURES_API}/${structureId}/update/`) &&
        res.request().method() === 'PATCH'
    )
    await editModal.getByRole('button', { name: /Save Changes/i }).click()
    expect((await updatePromise).status()).toBe(200)
    await expect(editModal).toBeHidden({ timeout: 10000 })

    // Record Audit History
    const historyPromise = page.waitForResponse(
      (res) =>
        res.url().includes(`${STRUCTURES_API}/${structureId}/history/`) &&
        res.request().method() === 'GET'
    )
    await openDetailDropdownAction(page, /Record Audit History|Audit History/i)
    expect((await historyPromise).status()).toBe(200)
    const histModal = page.locator('.modal.show')
    await expect(histModal).toBeVisible()
    await histModal.locator('.btn-close, button:has-text("Close")').first().click()
    await expect(histModal).toBeHidden()

    // Delete Structure from detail page (must NOT trigger phantom 400/404 refetch!)
    await openDetailDropdownAction(page, /Delete Structure/i)
    const delModal = page.locator('.modal.show')
    await expect(delModal).toBeVisible()
    const delPromise = page.waitForResponse(
      (res) =>
        res.url().includes(`${STRUCTURES_API}/${structureId}/delete/`) &&
        res.request().method() === 'DELETE'
    )
    await delModal.getByRole('button', { name: /Delete|Confirm/i }).last().click()
    expect((await delPromise).status()).toBeLessThan(300)
    await page.waitForURL(/\/salary\/salary-structures(?:\?|$)/, { timeout: 15000 })
    await page.waitForTimeout(400)
    cleanupQueue.pop()
  })

  test('6. Bonus Records: single Bulk dropdown, guide, live calculate-amount modal, detail single KPI strip', async () => {
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${BONUS_RECORDS_API}/fetch-all/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${BONUS_RECORDS_API}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/salary/bonus-records')
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)
    await assertNoHorizontalOverflow(page, 'bonus-records list')

    // Regression check: there must NOT be duplicate Bulk buttons in the toolbar
    const visibleBulkBtns = await page
      .locator('.crud-action-row button:visible', { hasText: /^Bulk/i })
      .count()
    expect(visibleBulkBtns).toBeLessThanOrEqual(1)

    await verifyGuideButtonOpensPanel(page)
    await openModelHistoryAndClose(page, BONUS_RECORDS_API)

    // Ensure at least one active BonusType exists so Create Bonus Record exercises live /calculate-amount/
    const headers = await authHeaders(page)
    const utilsJson = await utilsRes.json().catch(() => ({}))
    const companyId = utilsJson?.companies?.[0]?.id || 1
    const existingBonusTypesRes = await page.request.get(
      `${API}${BONUS_RECORDS_API}/utils/?company_id=${companyId}&bonus_type=true`,
      { headers }
    )
    const existingBonusTypes = await existingBonusTypesRes.json().catch(() => ({}))
    const hasBonusTypes = (existingBonusTypes?.bonus_type?.results || []).length > 0
    if (!hasBonusTypes) {
      const seedRes = await page.request.post(`${API}${BONUS_TYPES_API}/create/`, {
        headers: { ...headers, 'Content-Type': 'application/json' },
        data: {
          company: companyId,
          bonus_name: `E2E Seed Bonus ${String(Date.now()).slice(-6)}`,
          calculation_type: 'FIXED',
          default_amount: '5000.00',
          is_taxable: true,
          is_active: true,
          description: 'Temporary E2E bonus type for Bonus Records calculate-amount verification',
        },
      })
      expect(seedRes.ok(), `BonusType seed failed with status ${seedRes.status()}`).toBe(true)
      const seeded = await seedRes.json().catch(() => ({}))
      const seededId = seeded?.id || seeded?.data?.id
      if (seededId) cleanupQueue.push(`${BONUS_TYPES_API}/${seededId}/delete/`)
    }

    // Open Create Bonus Record modal and verify Dhaka default date + live breakdown calculation
    await page.getByRole('button', { name: /Create/i }).first().click()
    const createModal = page.locator('.modal.show')
    await expect(createModal).toBeVisible()
    expect(await createModal.locator('form form').count()).toBe(0)

    const companyTrigger = createModal.getByText(/Select Company/i).first()
    if (await companyTrigger.isVisible().catch(() => false)) {
      await selectFirstDropdownOption(page, companyTrigger)
    }

    // Select Employee & Bonus Type to exercise /calculate-amount/ and BonusBreakdownCard
    const empTrigger = createModal.getByText(/Select Employee/i).first()
    if (await empTrigger.isVisible().catch(() => false)) {
      await selectFirstDropdownOption(page, empTrigger)
      const bonusTrigger = createModal.getByText(/Select Bonus Type/i).first()
      if (await bonusTrigger.isVisible().catch(() => false)) {
        const calcPromise = page.waitForResponse(
          (res) =>
            res.url().includes(`${BONUS_RECORDS_API}/calculate-amount/`) &&
            res.request().method() === 'GET'
        )
        await selectFirstDropdownOption(page, bonusTrigger)
        const calcRes = await calcPromise
        expect(calcRes.status()).toBe(200)
        await expect(createModal.getByText(/Bonus Breakdown/i)).toBeVisible({ timeout: 8000 })
      }
    }

    await createModal.locator('.modal-footer button', { hasText: /Cancel/i }).first().click()
    await expect(createModal).toBeHidden()

    // Open first existing Bonus Record detail page and verify single KPI strip (no duplicate BonusRecordKpiCards!)
    const firstRow = page.locator('tbody tr').first()
    if (await firstRow.isVisible().catch(() => false)) {
      const link = firstRow.locator('a[href*="/salary/bonus-records/"]').first()
      if (await link.isVisible().catch(() => false)) {
        await link.click()
        await page.waitForURL(/\/salary\/bonus-records\/\d+/, { timeout: 15000 })
        await expect(page.getByText(/^Bonus Amount$/i).first()).toBeVisible({ timeout: 15000 })
        await assertNoHorizontalOverflow(page, 'bonus-records detail')
        await verifyGuideButtonOpensPanel(page)

        // Regression check: "Bonus Amount" KPI heading must appear ONCE (previously duplicated!)
        const bonusAmountHeadings = await page.getByText(/^Bonus Amount$/i).count()
        expect(bonusAmountHeadings).toBe(1)
      }
    }
  })

  test('7. Hygiene gate: zero page errors, zero 4xx/5xx API errors, zero React DOM/nesting warnings', async () => {
    expect(pageErrors, `Page errors: ${pageErrors.join(' | ')}`).toEqual([])
    expect(apiErrors, `API errors: ${apiErrors.join(' | ')}`).toEqual([])
    expect(reactWarnings, `React DOM/nesting warnings: ${reactWarnings.join(' | ')}`).toEqual([])
  })
})
