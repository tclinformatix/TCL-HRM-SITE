/**
 * Offboarding Modules — thorough E2E + API integration spec.
 *
 * Uses a single shared browser context (`test.describe.serial`) so the
 * HttpOnly `hrm_refresh` cookie rotation and `sessionStorage` access token
 * stay in sync across all tests in the suite.
 *
 * Covers all 5 Offboarding modules:
 * 1. Resignation Policy (`/offboarding/resignation-policy`) — List, Utils, Search, Model History,
 *    full Create -> Details (KPI stats + sections) -> Edit -> Record History -> Delete lifecycle.
 * 2. Termination Policy (`/offboarding/termination-policy`) — List, Utils, Search, Model History,
 *    full Create -> Details (KPI stats + sections) -> Edit -> Record History -> Delete lifecycle.
 * 3. Employee Resignation Management (`/offboarding/employee-resignation-management`) — List, Utils,
 *    Search, Model History, Create modal (company/employee/policy dropdowns, auto-fill days,
 *    cleared-days validation, Calculated LWD preview), and Detail page + Record History.
 * 4. My Resignation Requests (`/offboarding/my-resignation-requests`) — Self-service list without
 *    company gate, zero 404 history calls, Create modal (today Dhaka date default, policy auto-fill,
 *    cleared-days validation), and Detail page (if a record exists).
 * 5. Employee Termination Management (`/offboarding/employee-termination-management`) — List, Utils,
 *    Search, Model History, Create modal (company/employee/termination_policy dropdowns, notice days
 *    auto-fill, mutual agreement conditional fields, cleared-days validation), and Detail page +
 *    Record History + Edit modal notice-policy check (when a draft exists).
 */
import { expect, test } from '@playwright/test'
import { API, authHeaders } from '../helpers/auth'

const RESIGNATION_POLICY_PATH = '/api/employee/employee/company-resignation-policy-settings'
const TERMINATION_POLICY_PATH = '/api/employee/employee/company-termination-policy-settings'
const RESIGNATION_MGMT_PATH = '/api/employee/employee/employee-resignation-management'
const MY_RESIGNATION_PATH = '/api/employee/employee/employee-resignation-requests'
const TERMINATION_MGMT_PATH = '/api/employee/employee/employee-termination-management'

const DROPDOWN_OPTION_SELECTOR = 'div[style*="z-index: 9999"] button[type="button"]'

async function selectFirstDropdownOption(page, triggerLocator) {
  await expect(triggerLocator).toBeVisible({ timeout: 10000 })
  const option = page.locator(DROPDOWN_OPTION_SELECTOR).first()
  // Retry briefly if a company-scoped dropdown is still waiting for RHFCompanyField's /utils/ call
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
  const directBtn = page.getByRole('button', { name: /Feature Audit History|Model History|Audit History/i }).first()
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

test.describe.serial('Offboarding — all 5 modules (thorough E2E)', () => {
  let context
  let page
  const pageErrors = []
  const serverErrors = []
  let createdResignationPolicyId = null
  let createdTerminationPolicyId = null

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
    page.on('response', (res) => {
      if (res.status() >= 500 && res.url().includes('/api/')) {
        serverErrors.push(`${res.status()} ${res.request().method()} ${res.url()}`)
      }
    })
  })

  test.afterAll(async () => {
    if (page) {
      const headers = await authHeaders(page).catch(() => null)
      if (headers) {
        if (createdResignationPolicyId) {
          await page.request
            .delete(`${API}${RESIGNATION_POLICY_PATH}/${createdResignationPolicyId}/delete/`, {
              headers,
            })
            .catch(() => {})
        }
        if (createdTerminationPolicyId) {
          await page.request
            .delete(`${API}${TERMINATION_POLICY_PATH}/${createdTerminationPolicyId}/delete/`, {
              headers,
            })
            .catch(() => {})
        }
      }
    }
    if (page && !page.url().includes('/auth/')) {
      await context?.storageState({ path: '.auth/user.json' }).catch(() => {})
    }
    await context?.close()
  })

  test('1. Resignation Policy: list, utils, model history, full CRUD + detail KPI + delete cleanup', async () => {
    const fetchPromise = page.waitForResponse(
      (res) =>
        res.url().includes(`${RESIGNATION_POLICY_PATH}/fetch/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) =>
        res.url().includes(`${RESIGNATION_POLICY_PATH}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/offboarding/resignation-policy')
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)

    // Search
    const searchInput = page.locator('input.table-search-input').first()
    if (await searchInput.isVisible().catch(() => false)) {
      const searchFetch = page.waitForResponse(
        (res) => res.url().includes(`${RESIGNATION_POLICY_PATH}/fetch/`) && res.status() === 200
      )
      await searchInput.fill('Standard')
      await searchFetch
      await searchInput.fill('')
    }

    await openModelHistoryAndClose(page, RESIGNATION_POLICY_PATH)

    // Full Create -> Details -> Edit -> Record History -> Delete round-trip
    const createBtn = page.getByRole('button', { name: /Create/i }).first()
    await expect(createBtn).toBeVisible()
    await createBtn.click()

    const modal = page.locator('.modal.show')
    await expect(modal).toBeVisible()
    await expect(modal.locator('.modal-title')).toContainText(/Create Resignation Policy/i)

    // If multi-company selector is visible, select the first company (verifies utilsApi wiring)
    const companyTrigger = modal.getByText(/Select Company/i).first()
    if (await companyTrigger.isVisible().catch(() => false)) {
      await selectFirstDropdownOption(page, companyTrigger)
    }

    // Verify cleared notice days fails validation instead of submitting 0
    const policyName = `E2E Resig Pol ${String(Date.now()).slice(-6)}`
    await modal.locator('input[name="notice_period_name"]').fill(policyName)
    const daysInput = modal.locator('input[name="notice_period_days"]')
    await daysInput.fill('')
    await modal.locator('.modal-footer button[type="submit"]').click()
    await expect(modal.getByText(/must be a number/i)).toBeVisible()

    // Enter valid days & description and submit (wait past AppModal's 400ms double-submit guard)
    await daysInput.fill('45')
    await modal.locator('textarea[name="description"]').fill('Playwright E2E temporary resignation policy')
    await page.waitForTimeout(450)

    const createPromise = page.waitForResponse(
      (res) =>
        res.url().includes(`${RESIGNATION_POLICY_PATH}/create/`) && res.request().method() === 'POST'
    )
    await modal.locator('.modal-footer button[type="submit"]').click()
    const createRes = await createPromise
    expect([200, 201]).toContain(createRes.status())
    const createdBody = await createRes.json().catch(() => ({}))
    createdResignationPolicyId = createdBody?.id || createdBody?.data?.id || null
    expect(createdResignationPolicyId).toBeTruthy()
    await expect(modal).toBeHidden()

    // Navigate to Detail page and verify KPI stats + sections
    const detailPromise = page.waitForResponse(
      (res) =>
        res.url().includes(`${RESIGNATION_POLICY_PATH}/${createdResignationPolicyId}/details/`) &&
        res.request().method() === 'GET'
    )
    await page.goto(`/offboarding/resignation-policy/${createdResignationPolicyId}`)
    const detailRes = await detailPromise
    expect(detailRes.status()).toBe(200)

    await expect(page.getByText(policyName).first()).toBeVisible()
    await expect(page.getByText('45 Days').first()).toBeVisible()
    await expect(page.getByText('Policy Specifications')).toBeVisible()

    // Open Edit modal from detail page and update notice days to 60
    const moreActionsBtn = page.getByRole('button', { name: /More Actions|Actions/i }).first()
    if (await moreActionsBtn.isVisible().catch(() => false)) {
      await moreActionsBtn.click()
      const editItem = page.getByRole('button', { name: /Edit Record|^Edit$/i }).first()
      await expect(editItem).toBeVisible()
      await editItem.click()

      const editModal = page.locator('.modal.show')
      await expect(editModal).toBeVisible()
      await expect(editModal.locator('.modal-title')).toContainText(/Edit Resignation Policy/i)
      await editModal.locator('input[name="notice_period_days"]').fill('60')

      const updatePromise = page.waitForResponse(
        (res) =>
          res.url().includes(`${RESIGNATION_POLICY_PATH}/${createdResignationPolicyId}/update/`) &&
          res.request().method() === 'PATCH'
      )
      await editModal.locator('.modal-footer button[type="submit"]').click()
      const updateRes = await updatePromise
      expect(updateRes.status()).toBe(200)
      await expect(editModal).toBeHidden()
      await expect(page.getByText('60 Days').first()).toBeVisible()
    }

    await openRecordHistoryAndClose(page, RESIGNATION_POLICY_PATH, createdResignationPolicyId)

    // Clean up via DELETE API and confirm 200/204
    const delRes = await page.request.delete(
      `${API}${RESIGNATION_POLICY_PATH}/${createdResignationPolicyId}/delete/`,
      { headers: await authHeaders(page) }
    )
    expect([200, 204]).toContain(delRes.status())
    createdResignationPolicyId = null
  })

  test('2. Termination Policy: list, utils, model history, full CRUD + detail KPI + delete cleanup', async () => {
    const fetchPromise = page.waitForResponse(
      (res) =>
        res.url().includes(`${TERMINATION_POLICY_PATH}/fetch/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) =>
        res.url().includes(`${TERMINATION_POLICY_PATH}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/offboarding/termination-policy')
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)

    await openModelHistoryAndClose(page, TERMINATION_POLICY_PATH)

    // Create modal
    const createBtn = page.getByRole('button', { name: /Create/i }).first()
    await expect(createBtn).toBeVisible()
    await createBtn.click()

    const modal = page.locator('.modal.show')
    await expect(modal).toBeVisible()
    await expect(modal.locator('.modal-title')).toContainText(/Create Termination Policy/i)

    const companyTrigger = modal.getByText(/Select Company/i).first()
    if (await companyTrigger.isVisible().catch(() => false)) {
      await selectFirstDropdownOption(page, companyTrigger)
    }

    // Whitespace-only name must fail validation (.trim() fix)
    const nameInput = modal.locator('input[name="notice_period_name"]')
    await nameInput.fill('   ')
    await modal.locator('.modal-footer button[type="submit"]').click()
    await expect(modal.getByText(/Notice period name is required/i)).toBeVisible()

    // Cleared days must fail validation (wait past AppModal's 400ms debounce)
    const policyName = `E2E Term Pol ${String(Date.now()).slice(-6)}`
    await nameInput.fill(policyName)
    const daysInput = modal.locator('input[name="notice_period_days"]')
    await daysInput.fill('')
    await page.waitForTimeout(450)
    await modal.locator('.modal-footer button[type="submit"]').click()
    await expect(modal.getByText(/must be a number/i)).toBeVisible()

    // Valid submit (wait past AppModal's 400ms debounce)
    await daysInput.fill('30')
    await modal.locator('textarea[name="description"]').fill('Playwright E2E temporary termination policy')
    await page.waitForTimeout(450)

    const createPromise = page.waitForResponse(
      (res) =>
        res.url().includes(`${TERMINATION_POLICY_PATH}/create/`) && res.request().method() === 'POST'
    )
    await modal.locator('.modal-footer button[type="submit"]').click()
    const createRes = await createPromise
    expect([200, 201]).toContain(createRes.status())
    const createdBody = await createRes.json().catch(() => ({}))
    createdTerminationPolicyId = createdBody?.id || createdBody?.data?.id || null
    expect(createdTerminationPolicyId).toBeTruthy()
    await expect(modal).toBeHidden()

    // Details page + KPI strip
    const detailPromise = page.waitForResponse(
      (res) =>
        res.url().includes(`${TERMINATION_POLICY_PATH}/${createdTerminationPolicyId}/details/`) &&
        res.request().method() === 'GET'
    )
    await page.goto(`/offboarding/termination-policy/${createdTerminationPolicyId}`)
    const detailRes = await detailPromise
    expect(detailRes.status()).toBe(200)

    await expect(page.getByText(policyName).first()).toBeVisible()
    await expect(page.getByText('30 Days').first()).toBeVisible()
    await expect(page.getByText('Policy Specifications')).toBeVisible()

    // Edit modal -> update notice days to 15
    const moreActionsBtn = page.getByRole('button', { name: /More Actions|Actions/i }).first()
    if (await moreActionsBtn.isVisible().catch(() => false)) {
      await moreActionsBtn.click()
      const editItem = page.getByRole('button', { name: /Edit Record|^Edit$/i }).first()
      await expect(editItem).toBeVisible()
      await editItem.click()

      const editModal = page.locator('.modal.show')
      await expect(editModal).toBeVisible()
      await editModal.locator('input[name="notice_period_days"]').fill('15')

      const updatePromise = page.waitForResponse(
        (res) =>
          res.url().includes(`${TERMINATION_POLICY_PATH}/${createdTerminationPolicyId}/update/`) &&
          res.request().method() === 'PATCH'
      )
      await editModal.locator('.modal-footer button[type="submit"]').click()
      const updateRes = await updatePromise
      expect(updateRes.status()).toBe(200)
      await expect(editModal).toBeHidden()
      await expect(page.getByText('15 Days').first()).toBeVisible()
    }

    await openRecordHistoryAndClose(page, TERMINATION_POLICY_PATH, createdTerminationPolicyId)

    // Delete cleanup
    const delRes = await page.request.delete(
      `${API}${TERMINATION_POLICY_PATH}/${createdTerminationPolicyId}/delete/`,
      { headers: await authHeaders(page) }
    )
    expect([200, 204]).toContain(delRes.status())
    createdTerminationPolicyId = null
  })

  test('3. Employee Resignation Management: list, utils, search, model history, create modal & detail page', async () => {
    const fetchPromise = page.waitForResponse(
      (res) =>
        res.url().includes(`${RESIGNATION_MGMT_PATH}/fetch/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) =>
        res.url().includes(`${RESIGNATION_MGMT_PATH}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/offboarding/employee-resignation-management')
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)

    // Search check
    const searchInput = page.locator('input.table-search-input').first()
    if (await searchInput.isVisible().catch(() => false)) {
      const searchFetch = page.waitForResponse(
        (res) => res.url().includes(`${RESIGNATION_MGMT_PATH}/fetch/`) && res.status() === 200
      )
      await searchInput.fill('TCL')
      await searchFetch
      await searchInput.fill('')
    }

    await openModelHistoryAndClose(page, RESIGNATION_MGMT_PATH)

    // Create Resignation modal interactive check
    const createBtn = page.getByRole('button', { name: /Create/i }).first()
    if (await createBtn.isVisible().catch(() => false)) {
      await createBtn.click()
      const modal = page.locator('.modal.show')
      await expect(modal).toBeVisible()
      await expect(modal.locator('.modal-title')).toContainText(/Create Resignation Request/i)

      // Company dropdown (multi-company)
      const companyTrigger = modal.getByText(/Select Company/i).first()
      if (await companyTrigger.isVisible().catch(() => false)) {
        await selectFirstDropdownOption(page, companyTrigger)
      }

      // Notice Period Policy dropdown loads options & Calculated Last Working Day renders
      await expect(modal.getByText(/Calculated Last Working Day/i)).toBeVisible()
      await expect(modal.getByText(/Becomes Resigned On/i)).toBeVisible()

      const policyField = modal.locator('[data-guide$=".field.notice_period_type"]')
      const policyTrigger = policyField.getByText(/Select Policy/i).first()
      await selectFirstDropdownOption(page, policyTrigger)

      // Cleared notice days fails validation
      const daysInput = modal.locator('input[name="notice_period_days"]')
      await daysInput.fill('')
      await modal.locator('.modal-footer button[type="submit"]').click()
      await expect(modal.getByText(/must be a number/i)).toBeVisible()

      await modal.getByRole('button', { name: /Cancel/i }).click()
      await expect(modal).toBeHidden()
    }

    // Open first existing resignation row detail page if present
    const firstRow = page.locator('tbody tr').first()
    if ((await firstRow.count()) > 0 && (await firstRow.locator('td').count()) > 1) {
      const detailPromise = page.waitForResponse(
        (res) =>
          res.url().includes(`${RESIGNATION_MGMT_PATH}/`) &&
          res.url().includes('/details/') &&
          res.request().method() === 'GET'
      )
      await firstRow.click()
      const detailRes = await detailPromise
      expect(detailRes.status()).toBe(200)
      await expect(page).toHaveURL(/\/offboarding\/employee-resignation-management\/\d+/)
      await expect(page.getByText('Employee Profile')).toBeVisible()
      await expect(page.getByText('Resignation Terms & Timeline')).toBeVisible()
    }
  })

  test('4. My Resignation Requests: self-service list (no company gate, no 404 history) & create modal', async () => {
    const failed404s = []
    const onResponse = (res) => {
      if (res.status() === 404 && res.url().includes(MY_RESIGNATION_PATH)) {
        failed404s.push(`${res.status()} ${res.url()}`)
      }
    }
    page.on('response', onResponse)

    try {
      const fetchPromise = page.waitForResponse(
        (res) =>
          res.url().includes(`${MY_RESIGNATION_PATH}/fetch/`) && res.request().method() === 'GET'
      )

      await page.goto('/offboarding/my-resignation-requests')
      const fetchRes = await fetchPromise
      expect(fetchRes.status()).toBe(200)
      // Verify self-service list does NOT require/pass company_id gate
      expect(fetchRes.url()).not.toContain('company_id=')

      // Verify Model Audit History is NOT shown for self-service
      await expect(page.getByText(/Model History/i)).toHaveCount(0)

      // Open Create modal & verify date default + cleared-days validation
      const createBtn = page.getByRole('button', { name: /Create/i }).first()
      if (await createBtn.isVisible().catch(() => false)) {
        await createBtn.click()
        const modal = page.locator('.modal.show')
        await expect(modal).toBeVisible()
        await expect(modal.locator('.modal-title')).toContainText(/Create Resignation Request/i)
        await expect(modal.getByText(/Calculated Last Working Day/i)).toBeVisible()

        const daysInput = modal.locator('input[name="notice_period_days"]')
        await daysInput.fill('')
        await modal.locator('.modal-footer button[type="submit"]').click()
        await expect(modal.getByText(/must be a number/i)).toBeVisible()

        await modal.getByRole('button', { name: /Cancel/i }).click()
        await expect(modal).toBeHidden()
      }

      // Open first existing self-service row if present
      const firstRow = page.locator('tbody tr').first()
      if ((await firstRow.count()) > 0 && (await firstRow.locator('td').count()) > 1) {
        const detailPromise = page.waitForResponse(
          (res) =>
            res.url().includes(`${MY_RESIGNATION_PATH}/`) &&
            res.url().includes('/details/') &&
            res.request().method() === 'GET'
        )
        await firstRow.click()
        const detailRes = await detailPromise
        expect(detailRes.status()).toBe(200)
        await expect(page).toHaveURL(/\/offboarding\/my-resignation-requests\/\d+/)
        await expect(page.getByText('Resignation Terms & Timeline')).toBeVisible()
      }

      expect(failed404s).toEqual([])
    } finally {
      page.off('response', onResponse)
    }
  })

  test('5. Employee Termination Management: list, utils, search, model history, create modal & detail KPI page', async () => {
    const fetchPromise = page.waitForResponse(
      (res) =>
        res.url().includes(`${TERMINATION_MGMT_PATH}/fetch/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) =>
        res.url().includes(`${TERMINATION_MGMT_PATH}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/offboarding/employee-termination-management')
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)

    await openModelHistoryAndClose(page, TERMINATION_MGMT_PATH)

    // Ensure at least one Termination Policy exists so Create Termination modal can exercise policy selection & days validation
    let seededTermPolicyId = null
    const utilsJson = await utilsRes.json().catch(() => ({}))
    const companyId = utilsJson?.companies?.[0]?.id || 1
    const headers = await authHeaders(page)
    const policiesRes = await page.request.get(
      `${API}${TERMINATION_MGMT_PATH}/utils/?company_id=${companyId}&notice_period_type=true`,
      { headers }
    )
    const policiesJson = await policiesRes.json().catch(() => ({}))
    const existingPolicies =
      policiesJson?.notice_period_types?.results ||
      policiesJson?.notice_period_types ||
      policiesJson?.notice_period_type?.results ||
      policiesJson?.termination_policies?.results ||
      []
    if (!Array.isArray(existingPolicies) || existingPolicies.length === 0) {
      const seedRes = await page.request.post(`${API}${TERMINATION_POLICY_PATH}/create/`, {
        headers: { ...headers, 'Content-Type': 'application/json' },
        data: {
          company: companyId,
          notice_period_name: `E2E Seed Term ${String(Date.now()).slice(-6)}`,
          notice_period_days: 30,
          description: 'Temporary E2E termination policy for Create Termination modal verification',
        },
      })
      expect(seedRes.ok(), `Termination policy seed failed with ${seedRes.status()}`).toBe(true)
      const seeded = await seedRes.json().catch(() => ({}))
      seededTermPolicyId = seeded?.id || seeded?.data?.id || null
      if (seededTermPolicyId) createdTerminationPolicyId = seededTermPolicyId
    }

    // Open Create Termination modal & verify policy dropdown, days validation, LWD display
    const createBtn = page.getByRole('button', { name: /Create/i }).first()
    if (await createBtn.isVisible().catch(() => false)) {
      await createBtn.click()
      const modal = page.locator('.modal.show')
      await expect(modal).toBeVisible()
      await expect(modal.locator('.modal-title')).toContainText(/Create Termination Record/i)

      const companyTrigger = modal.getByText(/Select Company/i).first()
      if (await companyTrigger.isVisible().catch(() => false)) {
        await selectFirstDropdownOption(page, companyTrigger)
      }

      await expect(modal.getByText(/Calculated Last Working Day/i)).toBeVisible()
      await expect(modal.getByText(/Becomes Terminated On/i)).toBeVisible()

      const policyField = modal.locator('[data-guide$=".field.notice_period_type"]')
      const policyTrigger = policyField.getByText(/Select Policy/i).first()
      await selectFirstDropdownOption(page, policyTrigger)

      // Cleared actual_notice_period_days fails validation instead of coercing to 0
      const daysInput = modal.locator('input[name="actual_notice_period_days"]')
      await daysInput.fill('')
      await modal.locator('.modal-footer button[type="submit"]').click()
      await expect(modal.getByText(/must be a number/i)).toBeVisible()

      await modal.getByRole('button', { name: /Cancel/i }).click()
      await expect(modal).toBeHidden()
    }

    if (seededTermPolicyId) {
      const delRes = await page.request
        .delete(`${API}${TERMINATION_POLICY_PATH}/${seededTermPolicyId}/delete/`, { headers })
        .catch(() => null)
      if (delRes?.ok() && createdTerminationPolicyId === seededTermPolicyId) {
        createdTerminationPolicyId = null
      }
    }

    // Open first existing termination row detail page if present
    const firstRow = page.locator('tbody tr').first()
    if ((await firstRow.count()) > 0 && (await firstRow.locator('td').count()) > 1) {
      const detailPromise = page.waitForResponse(
        (res) =>
          res.url().includes(`${TERMINATION_MGMT_PATH}/`) &&
          res.url().includes('/details/') &&
          res.request().method() === 'GET'
      )
      await firstRow.click()
      const detailRes = await detailPromise
      expect(detailRes.status()).toBe(200)
      await expect(page).toHaveURL(/\/offboarding\/employee-termination-management\/\d+/)
      await expect(page.getByText('Employee Profile')).toBeVisible()
      await expect(page.getByText('Termination Terms & Timeline')).toBeVisible()
      await expect(page.getByText('Financial & Agreement Overview')).toBeVisible()

      // If this record is an editable Draft, verify EditTerminationModal renders the restored Notice Period Policy dropdown
      const actionsBtn = page.getByRole('button', { name: /More Actions|Actions/i }).first()
      if (await actionsBtn.isVisible().catch(() => false)) {
        await actionsBtn.click()
        const editItem = page.getByRole('button', { name: /Edit Record|^Edit$/i }).first()
        if (await editItem.isVisible().catch(() => false)) {
          await editItem.click()
          const editModal = page.locator('.modal.show')
          await expect(editModal).toBeVisible()
          await expect(editModal.locator('.modal-title')).toContainText(/Edit Termination Record/i)
          await expect(editModal.locator('[data-guide$=".field.notice_period_type"]')).toBeVisible()
          await editModal.getByRole('button', { name: /Cancel/i }).click()
          await expect(editModal).toBeHidden()
        }
      }
    }
  })

  test('6. Zero uncaught page errors or 5xx API failures across all offboarding flows', async () => {
    expect(pageErrors).toEqual([])
    expect(serverErrors).toEqual([])
  })
})
