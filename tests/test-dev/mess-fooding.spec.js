/**
 * Mess Fooding — comprehensive E2E + API + Responsive + Zero-Warning spec.
 *
 * Uses a single shared browser context (`test.describe.serial`) so HttpOnly
 * refresh-cookie rotation and `sessionStorage` access tokens stay in sync.
 *
 * Covers both Mess Fooding sidebar modules + detail workspace + both sub-tabs:
 * 1. Mess Fooding Config (`/mess-fooding/mess-fooding-config`) — list, Guide drawer, Model History, Create modal, Edit modal hydration, Record History
 * 2. Mess Fooding Management (`/mess-fooding/mess-fooding-management`) — list, Guide drawer, Model History, Pay Period filter -> Grand Totals footer -> Multi-Select checkboxes -> Bulk modal preview
 * 3. Mess Fooding Management Detail (Draft header) — Guide drawer, live non-zero KPI tiles, populated Header & Pay Period Information (zero blank '—'), Actions dropdown (Edit Record hydrated modal, Download PDF HTTP 200, Record History)
 * 4. Disbursements Tab CRUD Lifecycle — Create -> KPI/table sync -> Edit -> Delete with guaranteed cleanup
 * 5. Collection Records Tab CRUD Lifecycle & Excel Export — line-by-line Create -> Edit -> Delete + Excel Export HTTP 200 with guaranteed cleanup
 * 6. Submitted Header Workflow — verifies `Finalize` primary action button renders on Submitted headers
 * 7. Strict Hygiene Gate — zero page errors, zero 4xx/5xx API errors, zero React DOM warnings, and zero horizontal overflow across Desktop, Tablet, and Mobile.
 */
import { expect, test } from '@playwright/test'
import { API, authHeaders } from '../helpers/auth'

const CONFIG_API = '/api/mess-fooding/mess-fooding'
const HEADER_API = '/api/mess-fooding/mess-fooding-header'
const DEBITED_API = '/api/mess-fooding/mess-fooding-debited'
const CREDITED_API = '/api/mess-fooding/mess-fooding-credited'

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

async function pickDayInDatePicker(page, container, dayNumber) {
  const fieldInput = container.locator('input[name="date"], input[readonly]').first()
  const trigger = fieldInput.locator('xpath=ancestor::div[contains(@class,"form-control")]').first()
  await expect(trigger).toBeVisible({ timeout: 8000 })
  await trigger.scrollIntoViewIfNeeded()
  await trigger.click()

  const popover = page.locator('.custom-calendar-popover').last()
  await expect(popover).toBeVisible({ timeout: 8000 })

  const dayBtn = popover
    .locator('button.custom-calendar-day-btn:not([disabled])')
    .filter({ hasText: new RegExp(`^${dayNumber}$`) })
    .first()
  await expect(dayBtn).toBeVisible({ timeout: 8000 })
  await dayBtn.click()
  await expect(popover).toBeHidden({ timeout: 8000 })
}

async function openGuideAndClose(page, expectedTitleRegex) {
  const guideBtn = page
    .locator('button[aria-label*="guide" i], button[title*="guide" i], .guide-button')
    .locator('visible=true')
    .first()
  await expect(guideBtn).toBeVisible({ timeout: 10000 })
  await guideBtn.click()

  const drawer = page.locator('.offcanvas.show, [role="dialog"]').filter({ hasText: expectedTitleRegex }).first()
  await expect(drawer).toBeVisible({ timeout: 10000 })
  const closeBtn = drawer.locator('.btn-close, button[aria-label*="Close" i]').first()
  await closeBtn.click()
  await expect(drawer).toBeHidden({ timeout: 8000 })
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
  const directBtn = page.locator('.details-header-box').getByRole('button', { name: labelRegex }).first()
  if (await directBtn.isVisible().catch(() => false)) {
    await directBtn.click()
    return
  }
  const actionsBtn = page.locator('.details-header-box').getByRole('button', { name: /Actions/i }).first()
  await expect(actionsBtn).toBeVisible({ timeout: 10000 })
  await actionsBtn.click()
  const item = page
    .locator('.dropdown-menu.show .dropdown-item, .dropdown-menu.show button, [role="menu"] button')
    .filter({ hasText: labelRegex })
    .or(page.getByRole('button', { name: labelRegex }))
    .last()
  await expect(item).toBeVisible({ timeout: 8000 })
  await item.click()
}

async function openRowAction(page, row, labelRegex) {
  const inlineBtn = row.locator(`button[title*="${labelRegex.source}" i]`).first()
  if (await inlineBtn.isVisible().catch(() => false)) {
    await inlineBtn.scrollIntoViewIfNeeded()
    await inlineBtn.click()
    return
  }
  const dotsBtn = row.locator('button[title="Actions"], button').last()
  await expect(dotsBtn).toBeVisible({ timeout: 8000 })
  await dotsBtn.scrollIntoViewIfNeeded()
  await dotsBtn.click()
  await page.waitForTimeout(240)
  const item = page
    .locator('.dropdown-menu.show .dropdown-item, .dropdown-menu.show button, [role="menu"] button')
    .filter({ hasText: labelRegex })
    .or(page.getByRole('button', { name: labelRegex }))
    .last()
  await expect(item).toBeVisible({ timeout: 8000 })
  await item.click()
}

async function apiGet(page, path) {
  const headers = await authHeaders(page)
  const res = await page.request.get(`${API}${path}`, { headers })
  expect(res.ok(), `GET ${path} failed with ${res.status()}`).toBe(true)
  return res.json()
}

async function apiPost(page, path, data) {
  const headers = await authHeaders(page)
  const res = await page.request.post(`${API}${path}`, { headers, data })
  expect(res.ok(), `POST ${path} failed with ${res.status()}`).toBe(true)
  return res.json()
}

async function apiDelete(page, path, maxAttempts = 3) {
  let lastError = null
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const headers = await authHeaders(page)
      const res = await page.request.delete(`${API}${path}`, { headers })
      if (res.ok() || res.status() === 404) {
        return
      }
      const body = await res.text().catch(() => '')
      lastError = new Error(`DELETE ${path} failed with ${res.status()}: ${body.slice(0, 200)}`)
      if (res.status() < 500 && res.status() !== 429) {
        break
      }
    } catch (err) {
      lastError = err
    }
    if (attempt < maxAttempts) {
      await page.waitForTimeout(250 * attempt)
    }
  }
  throw lastError || new Error(`DELETE ${path} failed`)
}

test.describe.serial('Mess Fooding — Full Ship-Readiness Suite', () => {
  /** @type {import('@playwright/test').BrowserContext} */
  let context
  /** @type {import('@playwright/test').Page} */
  let page

  const pageErrors = []
  const reactWarnings = []
  const apiFailures = []

  let companyId = null
  let draftHeader = null
  let submittedHeader = null

  test.beforeAll(async ({ browser, baseURL }, testInfo) => {
    const projectUse = testInfo.project.use || {}
    context = await browser.newContext({
      baseURL,
      storageState: projectUse.storageState,
      viewport: projectUse.viewport,
      isMobile: projectUse.isMobile,
      hasTouch: projectUse.hasTouch,
    })
    page = await context.newPage()

    page.on('pageerror', (err) => {
      pageErrors.push(err.message)
    })

    page.on('console', (msg) => {
      const text = msg.text()
      if (
        text.includes('Warning:') ||
        text.includes('cannot be a descendant of') ||
        text.includes('validateDOMNesting') ||
        text.includes('React does not recognize') ||
        text.includes('Each child in a list should have a unique "key"')
      ) {
        reactWarnings.push(text.slice(0, 300))
      }
    })

    page.on('response', (res) => {
      const url = res.url()
      if (url.includes('/api/mess-fooding/') && res.status() >= 400) {
        apiFailures.push(`${res.request().method()} ${res.status()} ${url}`)
      }
    })
  })

  test.afterAll(async () => {
    await context?.close()
  })

  test('1. Mess Fooding Config — list, guide, create/edit modal hydration, history, responsive', async () => {
    const listPromise = page.waitForResponse(
      (res) => res.url().includes(`${CONFIG_API}/list/`) && res.request().method() === 'GET'
    )
    await page.goto('/mess-fooding/mess-fooding-config', { waitUntil: 'domcontentloaded' })
    const listRes = await listPromise
    expect(listRes.status()).toBe(200)

    const firstRow = page.locator('tbody tr').first()
    await expect(firstRow).toBeVisible({ timeout: 15000 })
    await assertNoHorizontalOverflow(page, 'Mess Fooding Config list')

    // Guide drawer
    await openGuideAndClose(page, /Mess Fooding Config/i)

    // Model audit history
    await openModelHistoryAndClose(page, CONFIG_API)

    // Create modal opens cleanly with Company + Location controls
    const createBtn = page.getByRole('button', { name: /Create/i }).first()
    await expect(createBtn).toBeVisible({ timeout: 10000 })
    await createBtn.click()
    const createModal = page.locator('.modal.show')
    await expect(createModal).toBeVisible()
    await expect(createModal.getByText(/Create Mess Fooding Config/i)).toBeVisible()
    await createModal.getByRole('button', { name: /Cancel/i }).click()
    await expect(createModal).toBeHidden()

    // Edit modal hydrates existing Company & Location
    const detailPromise = page.waitForResponse(
      (res) => res.url().includes(`${CONFIG_API}/`) && res.url().includes('/details/')
    )
    await openRowAction(page, firstRow, /Edit/i)
    const detailRes = await detailPromise
    expect(detailRes.status()).toBe(200)
    const editModal = page.locator('.modal.show')
    await expect(editModal).toBeVisible()
    await expect(editModal.getByText(/Edit Mess Fooding Config/i)).toBeVisible()
    await expect(editModal.getByRole('button', { name: /Save Changes/i })).toBeEnabled({ timeout: 10000 })
    await editModal.getByRole('button', { name: /Cancel/i }).click()
    await expect(editModal).toBeHidden()
  })

  test('2. Mess Fooding Management — list, guide, totals footer, multi-select & bulk modal preview', async () => {
    const listPromise = page.waitForResponse(
      (res) => res.url().includes(`${HEADER_API}/list/`) && res.request().method() === 'GET'
    )
    await page.goto('/mess-fooding/mess-fooding-management', { waitUntil: 'domcontentloaded' })
    const listRes = await listPromise
    expect(listRes.status()).toBe(200)

    const firstRow = page.locator('tbody tr').first()
    await expect(firstRow).toBeVisible({ timeout: 15000 })
    await assertNoHorizontalOverflow(page, 'Mess Fooding Management list')

    // Discover company, Draft header (with OPEN pay period), and Submitted header via authenticated API
    const utils = await apiGet(page, '/api/mess-fooding/mess-fooding-util/mess-fooding-header-util/?static=true')
    companyId = utils?.companies?.[0]?.id
    expect(companyId).toBeTruthy()

    const listData = await apiGet(page, `${HEADER_API}/list/?company_id=${companyId}&page=1&page_size=50`)
    const headers = listData?.results || []
    expect(headers.length).toBeGreaterThan(0)

    // Discover Draft headers (preferring OPEN pay period + highest available net_balance >= 25) and a Submitted header
    const draftCandidates = headers
      .filter((h) => h.can_submit)
      .sort((a, b) => Number(b.net_balance || 0) - Number(a.net_balance || 0))

    let fallbackOpenDraft = null
    for (const h of draftCandidates) {
      const det = await apiGet(page, `${HEADER_API}/${h.pk}/details/`)
      if (det?.pay_period_information?.status === 'OPEN') {
        if (!fallbackOpenDraft) {
          fallbackOpenDraft = { ...h, detail: det }
        }
        if (Number(h.net_balance || 0) >= 25) {
          draftHeader = { ...h, detail: det }
          break
        }
      }
    }
    if (!draftHeader && fallbackOpenDraft) {
      draftHeader = fallbackOpenDraft
    }
    if (!draftHeader && draftCandidates[0]) {
      draftHeader = {
        ...draftCandidates[0],
        detail: await apiGet(page, `${HEADER_API}/${draftCandidates[0].pk}/details/`),
      }
    }
    submittedHeader = headers.find((h) => h.can_finalize) || null
    expect(draftHeader, 'Expected at least one Draft Mess Fooding Header for E2E checks').toBeTruthy()

    // Guide drawer
    await openGuideAndClose(page, /Mess Fooding Management/i)

    // Model audit history
    await openModelHistoryAndClose(page, HEADER_API)

    // Filter by Draft header's pay period -> verify grand totals footer & Multi-Select checkbox selection
    const targetPeriodId = draftHeader.detail?.pay_period_information?.id
    if (targetPeriodId) {
      const filteredPromise = page.waitForResponse(
        (res) =>
          res.url().includes(`${HEADER_API}/list/`) &&
          res.url().includes(`pay_period_id=${targetPeriodId}`) &&
          res.request().method() === 'GET'
      )
      await page.goto(
        `/mess-fooding/mess-fooding-management?company_id=${companyId}&pay_period_id=${targetPeriodId}`,
        { waitUntil: 'domcontentloaded' }
      )
      const filteredRes = await filteredPromise
      expect(filteredRes.status()).toBe(200)
      await expect(page.locator('tbody tr').first()).toBeVisible({ timeout: 15000 })

      // Grand totals footer row visible
      await expect(page.locator('tfoot')).toContainText(/Total/i)

      // Multi-Select activates and selects eligible Draft header cleanly
      const multiSelectBtn = page.getByRole('button', { name: /Multi-Select/i })
      await expect(multiSelectBtn).toBeEnabled({ timeout: 10000 })
      await multiSelectBtn.click()

      const draftRow = page.locator('tbody tr').filter({ hasText: /Draft/i }).first()
      const rowCheckbox = draftRow.locator('input[type="checkbox"]:not([disabled])').first()
      await expect(rowCheckbox).toBeVisible({ timeout: 8000 })
      await rowCheckbox.check()

      const bulkSubmitBtn = page.getByRole('button', { name: /Bulk Submit/i })
      await expect(bulkSubmitBtn).toBeEnabled()
      await expect(bulkSubmitBtn).toContainText(/1/)
      await bulkSubmitBtn.click()

      const bulkModal = page.locator('.modal.show')
      await expect(bulkModal).toBeVisible()
      await expect(bulkModal.getByText(/Bulk Submit Mess Fooding Headers/i)).toBeVisible()
      await bulkModal.getByRole('button', { name: /Cancel/i }).click()
      await expect(bulkModal).toBeHidden()
    }
  })

  test('3. Mess Fooding Management Detail (Draft) — KPIs, summary fields, Edit modal, PDF export, guide', async () => {
    test.skip(!draftHeader, 'No Draft header available')
    const headerPk = draftHeader.pk

    await page.goto(`/mess-fooding/mess-fooding-management/${headerPk}`, {
      waitUntil: 'domcontentloaded',
    })
    await expect(page.locator('.details-header-title')).toContainText(
      draftHeader.mess_fooding_location,
      { timeout: 15000 }
    )
    await assertNoHorizontalOverflow(page, 'Mess Fooding Management Detail')

    // Guide drawer on Detail page
    await openGuideAndClose(page, /Mess Fooding Header Details/i)

    // KPI tiles reflect real non-zero financial data when present
    const kpiSection = page.locator('[data-guide="mess-fooding-management/detail.kpis"]')
    await expect(kpiSection).toBeVisible()
    await expect(kpiSection).toContainText(/Disbursed/i)
    await expect(kpiSection).toContainText(/Payroll Due/i)
    await expect(kpiSection).toContainText(/Collected by Payroll/i)
    await expect(kpiSection).toContainText(/Net Balance/i)
    if (Number(draftHeader.total_disbursed) > 0) {
      await expect(kpiSection).not.toContainText(/Disbursed \(Budget\)\s*৳0\.00/i)
    }

    // Header & Pay Period Information has populated values (NOT blank '—')
    const summaryCard = page.locator('[data-guide="mess-fooding-management/detail.summary"]')
    await expect(summaryCard).toBeVisible()
    await expect(summaryCard).toContainText(draftHeader.mess_fooding_company)
    await expect(summaryCard).toContainText(draftHeader.mess_fooding_location)
    await expect(summaryCard).toContainText(draftHeader.pay_period_name)
    await expect(summaryCard).toContainText(
      new RegExp(draftHeader.detail.pay_period_information.status, 'i')
    )

    // Edit Record modal renders populated fields (was previously completely empty!)
    await openDetailDropdownAction(page, /Edit Record/i)
    const editModal = page.locator('.modal.show')
    await expect(editModal).toBeVisible({ timeout: 10000 })
    await expect(editModal.getByText(/Edit Mess Fooding Header/i)).toBeVisible()
    await expect(editModal.getByText(/Mess Fooding Location/i)).toBeVisible()
    await expect(editModal.getByText(/Pay Period/i)).toBeVisible()
    await editModal.getByRole('button', { name: /Cancel/i }).click()
    await expect(editModal).toBeHidden()

    // Download PDF opens a new tab on the preview proxy, which redirects to the PDF.
    // The redirect is asserted rather than the viewer: headless Chromium has none.
    const previewPromise = page.context().waitForEvent('response', {
      predicate: (res) =>
        res.url().endsWith('/api/pdf-preview') && res.request().method() === 'POST',
    })
    await openDetailDropdownAction(page, /Download PDF/i)
    const previewRes = await previewPromise
    const sent = new URLSearchParams(previewRes.request().postData() || '')
    expect(sent.get('path')).toBe(`${HEADER_API}/export-pdf/`)
    expect(sent.get('query')).toContain('pay_period_id=')
    expect(previewRes.status()).toBe(303)
    expect(previewRes.headers().location).toMatch(/^\/api\/pdf-preview\/.+\.pdf$/)
    await Promise.all(
      page.context().pages().filter((tab) => tab !== page).map((tab) => tab.close())
    )

    // Record Audit History modal opens cleanly
    const historyPromise = page.waitForResponse(
      (res) => res.url().includes(`${HEADER_API}/${headerPk}/history/`) && res.request().method() === 'GET'
    )
    await openDetailDropdownAction(page, /Record Audit History/i)
    const historyRes = await historyPromise
    expect(historyRes.status()).toBe(200)
    const historyModal = page.locator('.modal.show')
    await expect(historyModal).toBeVisible()
    await historyModal.locator('.btn-close, button:has-text("Close")').first().click()
    await expect(historyModal).toBeHidden()
  })

  test('4. Disbursements Tab — Create, Edit, and Delete lifecycle with guaranteed cleanup', async () => {
    test.skip(
      !draftHeader || draftHeader.detail?.pay_period_information?.status !== 'OPEN',
      'Requires a Draft header in an OPEN pay period'
    )
    const headerPk = draftHeader.pk
    const period = draftHeader.detail.pay_period_information

    // Find an unused date within the pay period so uniqueness constraint on (header, date) never collides
    const existingDisb = await apiGet(
      page,
      `${CREDITED_API}/list/?company_id=${companyId}&mess_fooding_header_id=${headerPk}&page=1&page_size=100`
    )
    const usedDates = new Set((existingDisb?.results || []).map((r) => r.date))
    let pickDay = null
    const startDate = new Date(`${period.start_date}T00:00:00Z`)
    const endDate = new Date(`${period.end_date}T00:00:00Z`)
    for (let d = new Date(endDate); d >= startDate; d.setUTCDate(d.getUTCDate() - 1)) {
      const iso = d.toISOString().slice(0, 10)
      if (!usedDates.has(iso)) {
        pickDay = d.getUTCDate()
        break
      }
    }
    test.skip(!pickDay, 'No unused date left in pay period')

    let createdPk = null
    try {
      await page.goto(`/mess-fooding/mess-fooding-management/${headerPk}?tab=disbursements`, {
        waitUntil: 'domcontentloaded',
      })
      const addDisbBtn = page.getByRole('button', { name: /Add Disbursement/i })
      await expect(addDisbBtn).toBeVisible({ timeout: 15000 })
      await assertNoHorizontalOverflow(page, 'Disbursements Tab')

      // Open Create Disbursement modal
      await addDisbBtn.click()
      const modal = page.locator('.modal.show')
      await expect(modal).toBeVisible()

      // Verify clean context summary, custom submitLabel ("Save Disbursement"), and zero nested <form>
      await expect(modal).toContainText(draftHeader.mess_fooding_location)
      await expect(modal).toContainText(draftHeader.pay_period_name)
      const saveBtn = modal.getByRole('button', { name: /Save Disbursement/i })
      await expect(saveBtn).toBeVisible()
      const nestedForms = await modal.locator('form form').count()
      expect(nestedForms).toBe(0)

      // Pick the unused date via UniversalDatePicker
      await pickDayInDatePicker(page, modal, pickDay)

      // Enter amount and save
      await modal.locator('#disbursementAmount').fill('250')
      const createPromise = page.waitForResponse(
        (res) => res.url().includes(`${CREDITED_API}/create/`) && res.request().method() === 'POST'
      )
      await saveBtn.click()
      const createRes = await createPromise
      expect(createRes.status()).toBe(200)
      const createdBody = await createRes.json()
      createdPk = createdBody?.pk ?? createdBody?.id
      expect(createdPk).toBeTruthy()
      await expect(modal).toBeHidden({ timeout: 10000 })

      // Verify new row appears with ৳250.00
      const createdRow = page.locator('tbody tr').filter({ hasText: /250\.00/ }).first()
      await expect(createdRow).toBeVisible({ timeout: 10000 })

      // Edit disbursement
      const editBtn = createdRow.locator('button[title="Edit"]')
      await editBtn.scrollIntoViewIfNeeded()
      await editBtn.click()
      const editModal = page.locator('.modal.show')
      await expect(editModal).toBeVisible()
      await expect(editModal.getByRole('button', { name: /Update Disbursement/i })).toBeVisible()
      expect(await editModal.locator('form form').count()).toBe(0)
      await editModal.locator('#editDisbursementAmount').fill('300')

      const updatePromise = page.waitForResponse(
        (res) =>
          res.url().includes(`${CREDITED_API}/${createdPk}/update/`) &&
          res.request().method() === 'PATCH'
      )
      await editModal.getByRole('button', { name: /Update Disbursement/i }).click()
      const updateRes = await updatePromise
      expect(updateRes.status()).toBe(200)
      await expect(editModal).toBeHidden({ timeout: 10000 })

      // Delete disbursement via UI
      const updatedRow = page.locator('tbody tr').filter({ hasText: /300\.00/ }).first()
      await expect(updatedRow).toBeVisible({ timeout: 10000 })
      const deleteBtn = updatedRow.locator('button[title="Delete"]')
      await deleteBtn.scrollIntoViewIfNeeded()
      await deleteBtn.click()
      const confirmModal = page.locator('.modal.show')
      await expect(confirmModal).toBeVisible()

      const deletePromise = page.waitForResponse(
        (res) =>
          res.url().includes(`${CREDITED_API}/${createdPk}/delete/`) &&
          res.request().method() === 'DELETE'
      )
      await confirmModal.getByRole('button', { name: /^Delete$/i }).click()
      const deleteRes = await deletePromise
      expect(deleteRes.status()).toBe(200)
      createdPk = null
      await expect(confirmModal).toBeHidden({ timeout: 10000 })
    } finally {
      if (createdPk) {
        await apiDelete(page, `${CREDITED_API}/${createdPk}/delete/`)
      }
    }
  })

  test('5. Collection Records Tab — Line-by-line Create, Edit, Delete & Excel Export', async () => {
    test.skip(
      !draftHeader || draftHeader.detail?.pay_period_information?.status !== 'OPEN',
      'Requires a Draft header in an OPEN pay period'
    )
    const headerPk = draftHeader.pk
    const period = draftHeader.detail.pay_period_information

    let createdPk = null
    let tempDisbPk = null
    try {
      // If the Draft header has < ৳25 remaining disbursement budget, temporarily fund ৳250 on an unused date
      if (Number(draftHeader.net_balance || 0) < 25) {
        const existingDisb = await apiGet(
          page,
          `${CREDITED_API}/list/?company_id=${companyId}&mess_fooding_header_id=${headerPk}&page=1&page_size=100`
        )
        const usedDisbDates = new Set((existingDisb?.results || []).map((r) => r.date))
        let unusedIso = null
        const s = new Date(`${period.start_date}T00:00:00Z`)
        const e = new Date(`${period.end_date}T00:00:00Z`)
        for (let d = new Date(e); d >= s; d.setUTCDate(d.getUTCDate() - 1)) {
          const iso = d.toISOString().slice(0, 10)
          if (!usedDisbDates.has(iso)) {
            unusedIso = iso
            break
          }
        }
        test.skip(!unusedIso, 'No unused date left to fund temporary disbursement budget')
        const funded = await apiPost(page, `${CREDITED_API}/create/`, {
          mess_fooding_header: headerPk,
          date: unusedIso,
          amount: '250.00',
        })
        tempDisbPk = funded?.pk ?? funded?.id
      }

      // Pick a date in the pay period that does not yet have any collection entries to avoid unique constraint collisions
      const existingColl = await apiGet(
        page,
        `${DEBITED_API}/list/?company_id=${companyId}&mess_fooding_header_id=${headerPk}&page=1&page_size=100`
      )
      const usedCollDates = new Set((existingColl?.results || []).map((r) => r.date))
      let pickDay = null
      const startDate = new Date(`${period.start_date}T00:00:00Z`)
      const endDate = new Date(`${period.end_date}T00:00:00Z`)
      for (let d = new Date(endDate); d >= startDate; d.setUTCDate(d.getUTCDate() - 1)) {
        const iso = d.toISOString().slice(0, 10)
        if (!usedCollDates.has(iso)) {
          pickDay = d.getUTCDate()
          break
        }
      }
      if (!pickDay) pickDay = endDate.getUTCDate()

      await page.goto(`/mess-fooding/mess-fooding-management/${headerPk}?tab=collection-records`, {
        waitUntil: 'domcontentloaded',
      })
      const addCollBtn = page.getByRole('button', { name: /Add Collection Record/i })
      await expect(addCollBtn).toBeVisible({ timeout: 15000 })
      await assertNoHorizontalOverflow(page, 'Collection Records Tab')

      // Export Excel button works (HTTP 200 xlsx)
      const exportExcelBtn = page.getByRole('button', { name: /Export Excel/i })
      if (await exportExcelBtn.isVisible().catch(() => false)) {
        const excelPromise = page.waitForResponse(
          (res) =>
            res.url().includes(`${DEBITED_API}/export-excel/`) && res.request().method() === 'GET'
        )
        await exportExcelBtn.click()
        const excelRes = await excelPromise
        expect(excelRes.status()).toBe(200)
      }

      // Open Add Collection Records modal
      await addCollBtn.click()
      const modal = page.locator('.modal.show')
      await expect(modal).toBeVisible()
      await expect(modal).toContainText(draftHeader.mess_fooding_company)
      await expect(modal).toContainText(draftHeader.mess_fooding_location)
      await expect(modal).toContainText(draftHeader.pay_period_name)

      // Pick first employee, set unused date in pay period, enter ৳15
      const firstModalRow = modal.locator('tbody tr').first()
      const empTrigger = firstModalRow
        .locator('div.form-control, button, .form-select, [role="combobox"]')
        .filter({ hasText: /Select Employee/i })
        .first()
      await selectDropdownOption(page, empTrigger)

      await pickDayInDatePicker(page, firstModalRow, pickDay)

      await firstModalRow.locator('input[type="number"]').fill('15')
      const createPromise = page.waitForResponse(
        (res) => res.url().includes(`${DEBITED_API}/create/`) && res.request().method() === 'POST'
      )
      await firstModalRow.getByRole('button', { name: /Save Record/i }).click()
      const createRes = await createPromise
      expect(createRes.status()).toBe(200)
      const createdBody = await createRes.json()
      createdPk = createdBody?.pk ?? createdBody?.id
      expect(createdPk).toBeTruthy()

      // Modal stays open for line-by-line entry and offers Done button
      const doneBtn = modal.getByRole('button', { name: /^Done$/i })
      await expect(doneBtn).toBeVisible({ timeout: 8000 })
      await doneBtn.click()
      await expect(modal).toBeHidden({ timeout: 8000 })

      // Edit the created collection record from table
      const createdRow = page.locator('tbody tr').filter({ hasText: /15\.00/ }).first()
      await expect(createdRow).toBeVisible({ timeout: 10000 })
      const editBtn = createdRow.locator('button[title="Edit"]')
      await editBtn.scrollIntoViewIfNeeded()
      await editBtn.click()

      const editModal = page.locator('.modal.show')
      await expect(editModal).toBeVisible()
      await expect(editModal.getByRole('button', { name: /Update Record/i })).toBeVisible()
      expect(await editModal.locator('form form').count()).toBe(0)
      await editModal.locator('#editCollectionAmount').fill('20')

      const updatePromise = page.waitForResponse(
        (res) =>
          res.url().includes(`${DEBITED_API}/${createdPk}/update/`) &&
          res.request().method() === 'PATCH'
      )
      await editModal.getByRole('button', { name: /Update Record/i }).click()
      const updateRes = await updatePromise
      expect(updateRes.status()).toBe(200)
      await expect(editModal).toBeHidden({ timeout: 10000 })

      // Delete the collection record via UI
      const updatedRow = page.locator('tbody tr').filter({ hasText: /20\.00/ }).first()
      await expect(updatedRow).toBeVisible({ timeout: 10000 })
      const deleteBtn = updatedRow.locator('button[title="Delete"]')
      await deleteBtn.scrollIntoViewIfNeeded()
      await deleteBtn.click()
      const confirmModal = page.locator('.modal.show')
      await expect(confirmModal).toBeVisible()

      const deletePromise = page.waitForResponse(
        (res) =>
          res.url().includes(`${DEBITED_API}/${createdPk}/delete/`) &&
          res.request().method() === 'DELETE'
      )
      await confirmModal.getByRole('button', { name: /^Delete$/i }).click()
      const deleteRes = await deletePromise
      expect(deleteRes.status()).toBe(200)
      createdPk = null
      await expect(confirmModal).toBeHidden({ timeout: 10000 })
    } finally {
      try {
        if (createdPk) {
          await apiDelete(page, `${DEBITED_API}/${createdPk}/delete/`)
        }
      } finally {
        if (tempDisbPk) {
          await apiDelete(page, `${CREDITED_API}/${tempDisbPk}/delete/`)
        }
      }
    }
  })

  test('6. Submitted Header Detail — Finalize primary button renders and edit is locked', async () => {
    test.skip(!submittedHeader, 'No Submitted Mess Fooding Header available')

    await page.goto(`/mess-fooding/mess-fooding-management/${submittedHeader.pk}`, {
      waitUntil: 'domcontentloaded',
    })
    await expect(page.locator('.details-header-title')).toContainText(
      submittedHeader.mess_fooding_location,
      { timeout: 15000 }
    )
    await assertNoHorizontalOverflow(page, 'Submitted Header Detail')

    // Finalize primary action button is visible (was previously missing!)
    const finalizeBtn = page
      .locator('.details-header-box')
      .getByRole('button', { name: /^Finalize$/i })
    await expect(finalizeBtn).toBeVisible({ timeout: 10000 })

    // Sub-tab Add button is locked because header is Submitted (not Draft)
    await expect(page.getByRole('button', { name: /Add Collection Record/i })).toHaveCount(0)
  })

  test('7. Hygiene gate — zero page errors, zero Mess Fooding API errors, zero React DOM warnings', async () => {
    expect(pageErrors, `Page errors: ${pageErrors.join('\n')}`).toEqual([])
    expect(apiFailures, `API 4xx/5xx: ${apiFailures.join('\n')}`).toEqual([])
    expect(reactWarnings, `React DOM warnings: ${reactWarnings.join('\n')}`).toEqual([])
  })
})
