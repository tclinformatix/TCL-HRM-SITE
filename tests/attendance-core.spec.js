/**
 * Attendance Core Modules — comprehensive E2E + API + Responsive + Zero-Warning spec.
 *
 * Uses a single shared browser context (`test.describe.serial`) so the
 * HttpOnly `hrm_refresh` cookie rotation and `sessionStorage` access token
 * stay in sync across all tests in the suite.
 *
 * Covers:
 * - record-attendance (`/api/service_attendance/attendance-records`, Analytics, Modals, Reports, Audit)
 * - manual-attendance (`/api/service_attendance/manual-attendance`, Bulk Actions)
 * - employee-regularization (`/api/service_attendance/employee-regularization` + `[id]`)
 * - my-regularization-request (`/api/service_attendance/my-regularization-request` + `[id]`)
 * - workshifts (`/api/service_attendance/workshifts` + `[id]` + Assigned Employees)
 * - Strict Hygiene Gate across Mobile (`375x812`), Tablet (`768x1024`), and Desktop (`1920x1080`)
 */
import { expect, test } from '@playwright/test'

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

async function assertModalFitsViewport(page, modal, label) {
  await expect(modal).toBeVisible({ timeout: 10000 })
  await assertNoHorizontalOverflow(page, `${label} (modal open)`)
  const box = await modal.locator('.modal-content').first().boundingBox()
  const vw = await page.evaluate(() => window.innerWidth)
  if (box) {
    expect(box.width, `${label}: modal width ${box.width} exceeds viewport ${vw}`).toBeLessThanOrEqual(
      vw + 1
    )
  }
}

async function closeModalCleanly(page, modal) {
  const closeBtn = modal.locator('button:has-text("Close"), button:has-text("Cancel"), .btn-close').first()
  if (await closeBtn.isVisible().catch(() => false)) {
    await closeBtn.click()
  } else {
    await page.keyboard.press('Escape')
  }
  await expect(modal).toBeHidden({ timeout: 8000 })
}

async function verifyGuideButtonOpensPanel(page, expectedTitleRegex = null) {
  const guideBtn = page
    .locator('button[aria-label*="guide" i], button[title*="guide" i], .guide-button')
    .locator('visible=true')
    .first()
  if (!(await guideBtn.isVisible().catch(() => false))) return
  await guideBtn.click()
  const panel = expectedTitleRegex
    ? page.locator('.offcanvas.show, [role="dialog"]').filter({ hasText: expectedTitleRegex }).first()
    : page.locator('.offcanvas.show, [role="dialog"]').first()
  await expect(panel).toBeVisible({ timeout: 8000 })
  await assertNoHorizontalOverflow(page, 'guidance panel')
  const closeBtn = panel.locator('.btn-close, button[aria-label*="Close" i]').first()
  if (await closeBtn.isVisible().catch(() => false)) {
    await closeBtn.click()
  } else {
    await page.keyboard.press('Escape')
  }
  await expect(panel).toBeHidden({ timeout: 8000 })
}

async function openMoreActionsMenu(page) {
  const openDrawer = page.locator('.slide-track-viewport.is-open, .mobile-secondary-actions').first()
  if (await openDrawer.isVisible().catch(() => false)) {
    return true
  }
  const moreActionsBtn = page.getByRole('button', { name: /More Actions/i }).first()
  if (!(await moreActionsBtn.isVisible().catch(() => false))) return false
  await moreActionsBtn.click()
  await expect(openDrawer).toBeVisible({ timeout: 5000 }).catch(() => {})
  return true
}

async function openModelHistoryAndClose(page, apiPath) {
  const opened = await openMoreActionsMenu(page)
  const historyBtn = page
    .locator('.modal.show, .slide-track-viewport.is-open, [data-filter-actions]')
    .getByRole('button', { name: /Feature Audit History|Model History|Audit History/i })
    .or(page.locator('.dropdown-menu.show .dropdown-item', { hasText: /Audit History|Model History/i }))
    .first()
  if (await historyBtn.isVisible().catch(() => false)) {
    const historyPromise = page.waitForResponse(
      (res) => res.url().includes(`${apiPath}/model-history/`) && res.request().method() === 'GET'
    )
    await historyBtn.click()
    const historyRes = await historyPromise
    expect(historyRes.status()).toBe(200)
    const modal = page.locator('.modal.show').filter({ hasText: /History/i }).last()
    await assertModalFitsViewport(page, modal, `${apiPath} model-history`)
    await closeModalCleanly(page, modal)
    return
  }
  if (opened) {
    const closeDrawerBtn = page.locator('.mobile-secondary-actions').locator('..').locator('..').locator('.btn-close').first()
    if (await closeDrawerBtn.isVisible().catch(() => false)) {
      await closeDrawerBtn.click()
    }
  }
}

async function openRecordHistoryAndClose(page, apiPath, recordId) {
  const directBtn = page.getByRole('button', { name: /Record Audit History|Record History/i }).first()
  if (await directBtn.isVisible().catch(() => false)) {
    const historyPromise = page.waitForResponse(
      (res) => res.url().includes(`${apiPath}/${recordId}/history/`) && res.request().method() === 'GET'
    )
    await directBtn.click()
    const historyRes = await historyPromise
    expect(historyRes.status()).toBe(200)
    const modal = page.locator('.modal.show').last()
    await assertModalFitsViewport(page, modal, `${apiPath} record-history`)
    await closeModalCleanly(page, modal)
    return
  }
  const actionsBtn = page.getByRole('button', { name: /^Actions$|More Actions/i }).first()
  if (await actionsBtn.isVisible().catch(() => false)) {
    await actionsBtn.click()
    const item = page
      .locator('.dropdown-menu.show .dropdown-item, .dropdown-menu.show button, [role="menu"] button')
      .filter({ hasText: /Record History|Audit History|History/i })
      .first()
    if (await item.isVisible().catch(() => false)) {
      const historyPromise = page.waitForResponse(
        (res) => res.url().includes(`${apiPath}/${recordId}/history/`) && res.request().method() === 'GET'
      )
      await item.click()
      const historyRes = await historyPromise
      expect(historyRes.status()).toBe(200)
      const modal = page.locator('.modal.show').last()
      await assertModalFitsViewport(page, modal, `${apiPath} record-history`)
      await closeModalCleanly(page, modal)
    }
  }
}

test.describe.serial('Attendance — core modules (thorough)', () => {
  let context
  let page
  let storagePath = '.auth/user.json'
  const pageErrors = []
  const apiErrors = []
  const reactWarnings = []

  test.beforeAll(async ({ browser, baseURL }, testInfo) => {
    const projectUse = testInfo.project.use || {}
    storagePath = projectUse.storageState || '.auth/user.json'
    context = await browser.newContext({
      baseURL,
      storageState: storagePath,
      viewport: projectUse.viewport,
      isMobile: projectUse.isMobile,
      hasTouch: projectUse.hasTouch,
    })
    page = await context.newPage()

    await page.goto('/dashboards/analytics', { waitUntil: 'domcontentloaded' })
    await expect
      .poll(
        async () => {
          if (page.url().includes('/auth/')) return 'auth'
          const tok = await page.evaluate(() => sessionStorage.getItem('sec_access_token')).catch(() => null)
          return tok ? 'ok' : null
        },
        { timeout: 15000 }
      )
      .toBeTruthy()

    if (page.url().includes('/auth/') && process.env.E2E_USERNAME && process.env.E2E_PASSWORD) {
      await page.getByPlaceholder(/employee id|email/i).fill(process.env.E2E_USERNAME)
      await page.getByPlaceholder(/password/i).fill(process.env.E2E_PASSWORD)
      await page.getByRole('button', { name: /sign in|log in/i }).click()
      await page.waitForURL((url) => !url.pathname.startsWith('/auth/'), { timeout: 30000 })
      await expect.poll(() => page.evaluate(() => sessionStorage.getItem('sec_access_token'))).toBeTruthy()
      await context.storageState({ path: storagePath })
    }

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
        reactWarnings.push(text.slice(0, 260))
      }
    })
    page.on('response', (res) => {
      if (res.status() >= 400 && res.url().includes('/api/')) {
        apiErrors.push(`${res.status()} ${res.request().method()} ${res.url()}`)
      }
    })
  })

  test.afterAll(async () => {
    await context?.storageState({ path: storagePath }).catch(() => {})
    await context?.close()
  })

  test('1. record-attendance: fetch, utils, analytics, search, modals, reports, and guidance', async () => {
    const apiPath = '/api/service_attendance/attendance-records'
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${apiPath}/list-attendance-records/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${apiPath}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/attendance/record-attendance', { waitUntil: 'domcontentloaded' })
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)

    await assertNoHorizontalOverflow(page, 'record-attendance list')
    await verifyGuideButtonOpensPanel(page, /Attendance Records/i)

    // Analytics toggle check
    const analyticsBtn = page.getByRole('button', { name: /Analytics/i }).first()
    if (await analyticsBtn.isVisible().catch(() => false)) {
      await analyticsBtn.click()
      await page.waitForTimeout(400)
      await assertNoHorizontalOverflow(page, 'record-attendance analytics')
      await analyticsBtn.click().catch(() => {})
    }

    // Search filter + clear (clearing back to '' may hit React Query cache cleanly)
    const searchInput = page.getByPlaceholder(/Search/i).first()
    if (await searchInput.isVisible().catch(() => false)) {
      const searchFetch = page.waitForResponse(
        (res) => res.url().includes(`${apiPath}/list-attendance-records/`) && res.status() === 200
      )
      await searchInput.fill('TCL99999')
      await searchFetch
      await searchInput.fill('')
      await page.waitForTimeout(400)
    }

    // More Actions drawer -> Sync modal + Company Report Selection modal + Audit History
    if (await openMoreActionsMenu(page)) {
      const syncBtn = page.getByRole('button', { name: /Sync BioTime/i }).first()
      if (await syncBtn.isVisible().catch(() => false)) {
        await syncBtn.click()
        const modal = page.locator('.modal.show').filter({ hasText: /Sync from BioTime/i }).last()
        await assertModalFitsViewport(page, modal, 'SyncModal')
        await closeModalCleanly(page, modal)
      }
    }

    if (await openMoreActionsMenu(page)) {
      const exportReportsBtn = page.getByRole('button', { name: /Export Reports/i }).first()
      if (await exportReportsBtn.isVisible().catch(() => false)) {
        await exportReportsBtn.click()
        const modal = page.locator('.modal.show').filter({ hasText: /Select Company Report Type/i }).last()
        await assertModalFitsViewport(page, modal, 'CompanyReportSelectionModal')
        await closeModalCleanly(page, modal)
      }
    }

    await openModelHistoryAndClose(page, apiPath)

    // Check NotesModal & ReportSelectionModal / EmployeeReportModal when rows exist
    const firstRow = page.locator('tbody tr').first()
    if ((await firstRow.count()) > 0 && (await firstRow.locator('td').count()) > 1) {
      await firstRow.click()
      const notesModal = page.locator('.modal.show').filter({ hasText: /Attendance Punches/i }).last()
      await assertModalFitsViewport(page, notesModal, 'NotesModal')
      await closeModalCleanly(page, notesModal)

      const reportBtn = firstRow.locator('button[title="Employee Reports"]').first()
      if (await reportBtn.isVisible().catch(() => false)) {
        await reportBtn.click()
        const selModal = page.locator('.modal.show').filter({ hasText: /Select Report Type/i }).last()
        await assertModalFitsViewport(page, selModal, 'ReportSelectionModal')

        const weeklyCard = selModal.getByRole('button', { name: /Weekly Report/i }).first()
        const dailyCard = selModal.getByRole('button', { name: /Daily Report/i }).first()
        if (await weeklyCard.isVisible().catch(() => false)) {
          await weeklyCard.click()
          const empModal = page.locator('.modal.show').filter({ hasText: /Employee .* Report/i }).last()
          await assertModalFitsViewport(page, empModal, 'EmployeeReportModal Weekly')
          await closeModalCleanly(page, empModal)
        } else if (await dailyCard.isVisible().catch(() => false)) {
          await dailyCard.click()
          const empModal = page.locator('.modal.show').filter({ hasText: /Employee .* Report/i }).last()
          await assertModalFitsViewport(page, empModal, 'EmployeeReportModal Daily')
          await closeModalCleanly(page, empModal)
        } else {
          await closeModalCleanly(page, selModal)
        }
      }
    }
  })

  test('2. manual-attendance: fetch, utils, search, bulk update modal, and guidance', async () => {
    const apiPath = '/api/service_attendance/manual-attendance'
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${apiPath}/list-employees/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${apiPath}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/attendance/manual-attendance', { waitUntil: 'domcontentloaded' })
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)

    await assertNoHorizontalOverflow(page, 'manual-attendance list')
    await verifyGuideButtonOpensPanel(page, /Manual Attendance/i)

    if (await openMoreActionsMenu(page)) {
      const bulkBtn = page.getByRole('button', { name: /Bulk Actions/i }).first()
      if (await bulkBtn.isVisible().catch(() => false)) {
        await bulkBtn.click()
        const bulkUpdateItem = page
          .locator('.dropdown-menu.show .dropdown-item, .dropdown-menu.show button')
          .filter({ hasText: /Bulk Update/i })
          .first()
        if (await bulkUpdateItem.isVisible().catch(() => false)) {
          await bulkUpdateItem.click()
          const modal = page.locator('.modal.show').filter({ hasText: /Bulk Update Attendance/i }).last()
          await assertModalFitsViewport(page, modal, 'CreateManualAttendanceModal')
          expect(await modal.locator('form form').count()).toBe(0)
          await closeModalCleanly(page, modal)
        }
      }
    }
  })

  test('3. employee-regularization: list, guide, detail page, and record history', async () => {
    const apiPath = '/api/service_attendance/employee-regularization'
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${apiPath}/fetch-all/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${apiPath}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/attendance/employee-regularization', { waitUntil: 'domcontentloaded' })
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)

    await assertNoHorizontalOverflow(page, 'employee-regularization list')
    await verifyGuideButtonOpensPanel(page, /Employee Regularization/i)

    const firstRow = page.locator('tbody tr').first()
    if ((await firstRow.count()) > 0 && (await firstRow.locator('td').count()) > 1) {
      const detailPromise = page.waitForResponse(
        (res) => res.url().includes(`${apiPath}/`) && res.url().includes('/details/') && res.status() === 200
      )
      await firstRow.click()
      await detailPromise
      await expect(page).toHaveURL(/\/attendance\/employee-regularization\/\d+/)
      const recordId = page.url().match(/\/employee-regularization\/(\d+)/)?.[1]
      await assertNoHorizontalOverflow(page, 'employee-regularization detail')
      await verifyGuideButtonOpensPanel(page, /Regularization/i)
      if (recordId) await openRecordHistoryAndClose(page, apiPath, recordId)
    }
  })

  test('4. my-regularization-request: list, guide, create modal, and detail page', async () => {
    const apiPath = '/api/service_attendance/my-regularization-request'
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${apiPath}/fetch-all/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${apiPath}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/attendance/my-regularization-request', { waitUntil: 'domcontentloaded' })
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)

    await assertNoHorizontalOverflow(page, 'my-regularization-request list')
    await verifyGuideButtonOpensPanel(page, /My Regularization Request/i)

    const createBtn = page.getByRole('button', { name: /New Request|Create|Request|Apply/i }).first()
    if (await createBtn.isVisible().catch(() => false)) {
      await createBtn.click()
      const modal = page.locator('.modal.show').last()
      await assertModalFitsViewport(page, modal, 'my-regularization-request create modal')
      expect(await modal.locator('form form').count()).toBe(0)
      await closeModalCleanly(page, modal)
    }

    const firstRow = page.locator('tbody tr').first()
    if ((await firstRow.count()) > 0 && (await firstRow.locator('td').count()) > 1) {
      const detailPromise = page.waitForResponse(
        (res) => res.url().includes(`${apiPath}/`) && res.url().includes('/details/') && res.status() === 200
      )
      await firstRow.click()
      await detailPromise
      await expect(page).toHaveURL(/\/attendance\/my-regularization-request\/\d+/)
      await assertNoHorizontalOverflow(page, 'my-regularization-request detail')
      await verifyGuideButtonOpensPanel(page, /Regularization Request/i)
    }
  })

  test('5. workshifts: list, guide, create modal, detail page, and assigned employees sub-table', async () => {
    const apiPath = '/api/service_attendance/workshifts'
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${apiPath}/fetch-all/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${apiPath}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/attendance/workshifts', { waitUntil: 'domcontentloaded' })
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)

    await assertNoHorizontalOverflow(page, 'workshifts list')
    await verifyGuideButtonOpensPanel(page, /Work Shifts/i)

    const createBtn = page.getByRole('button', { name: /Create Work Shift|Create/i }).first()
    if (await createBtn.isVisible().catch(() => false)) {
      await createBtn.click()
      const modal = page.locator('.modal.show').last()
      await assertModalFitsViewport(page, modal, 'CreateWorkShiftModal')
      expect(await modal.locator('form form').count()).toBe(0)
      await closeModalCleanly(page, modal)
    }

    await openModelHistoryAndClose(page, apiPath)

    const firstRow = page.locator('tbody tr').first()
    if ((await firstRow.count()) > 0 && (await firstRow.locator('td').count()) > 1) {
      const detailPromise = page.waitForResponse(
        (res) => res.url().includes(`${apiPath}/`) && res.url().includes('/details/') && res.status() === 200
      )
      await firstRow.click()
      await detailPromise
      await expect(page).toHaveURL(/\/attendance\/workshifts\/\d+/)
      const recordId = page.url().match(/\/workshifts\/(\d+)/)?.[1]
      await expect(page.getByText('Assigned Employees', { exact: false })).toBeVisible({ timeout: 10000 })
      await assertNoHorizontalOverflow(page, 'workshifts detail')
      await verifyGuideButtonOpensPanel(page, /Work Shift/i)
      if (recordId) await openRecordHistoryAndClose(page, apiPath, recordId)
    }
  })

  test('6. Hygiene gate — zero page errors, zero Attendance API errors, zero React warnings', async () => {
    expect(pageErrors, `Page errors: ${pageErrors.join('\n')}`).toEqual([])
    expect(apiErrors, `API 4xx/5xx: ${apiErrors.join('\n')}`).toEqual([])
    expect(reactWarnings, `React DOM warnings: ${reactWarnings.join('\n')}`).toEqual([])
  })
})
