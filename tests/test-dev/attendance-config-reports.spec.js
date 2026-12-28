/**
 * Attendance Config & Reports Modules — comprehensive E2E + API + Responsive + Dark-Mode + Zero-Warning spec.
 *
 * Covers:
 * - holiday (company-holiday & employee-specific-holiday tabs + modals + guidance)
 * - overtime (overtime-type & overtime-record tabs + detail route + modals + guidance)
 * - attendance-settings (`/api/service_attendance/attendance-settings` + tabs modal + dark-mode check + guidance)
 * - attendance-reports (`/api/service_attendance/reports` + catalogue + live preview + guidance)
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

test.describe.serial('Attendance — config & reports modules (thorough)', () => {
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

    await page.goto('/settings', { waitUntil: 'domcontentloaded' })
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
        // Attendance settings returns 404 cleanly when a company is not configured yet
        if (res.status() === 404 && res.url().includes('/attendance-settings/get-attendance-settings/')) {
          return
        }
        apiErrors.push(`${res.status()} ${res.request().method()} ${res.url()}`)
      }
    })
  })

  test.afterAll(async () => {
    await context?.storageState({ path: storagePath }).catch(() => {})
    await context?.close()
  })

  test('1. holiday: company-holiday and employee-specific-holiday tabs, modals, and guidance', async () => {
    const companyHolidayFetch = page.waitForResponse(
      (res) => res.url().includes('/api/service_attendance/company-holiday/fetch-all/') && res.status() === 200
    )
    await page.goto('/attendance/holiday', { waitUntil: 'domcontentloaded' })
    await companyHolidayFetch

    await assertNoHorizontalOverflow(page, 'holiday company tab')
    await verifyGuideButtonOpensPanel(page, /Holiday Management/i)

    const addHolidayBtn = page.getByRole('button', { name: /Add Holiday|Create/i }).first()
    if (await addHolidayBtn.isVisible().catch(() => false)) {
      await addHolidayBtn.click()
      const modal = page.locator('.modal.show').last()
      await assertModalFitsViewport(page, modal, 'CreateCompanyHolidayModal')
      expect(await modal.locator('form form').count()).toBe(0)
      await closeModalCleanly(page, modal)
    }

    const empHolidayTab = page.getByRole('tab', { name: /Employee.*Holiday|Specific/i }).first()
    if (await empHolidayTab.isVisible().catch(() => false)) {
      const empHolidayFetch = page.waitForResponse(
        (res) =>
          res.url().includes('/api/service_attendance/employee-specific-holiday/fetch-employee-specific-holidays/') &&
          res.status() === 200
      )
      await empHolidayTab.click()
      await empHolidayFetch
      await assertNoHorizontalOverflow(page, 'holiday employee tab')

      const moreActionsBtn = page.getByRole('button', { name: /More Actions/i }).first()
      if (await moreActionsBtn.isVisible().catch(() => false)) {
        await moreActionsBtn.click()
        const bulkUpdateBtn = page.getByRole('button', { name: /Bulk Update/i }).first()
        if (await bulkUpdateBtn.isVisible().catch(() => false)) {
          await bulkUpdateBtn.click()
          const modal = page.locator('.modal.show').last()
          await assertModalFitsViewport(page, modal, 'BulkUpdateEmployeeSpecificHolidayModal')
          expect(await modal.locator('form form').count()).toBe(0)
          await closeModalCleanly(page, modal)
        }
      }
    }
  })

  test('2. overtime: overtime-type and overtime-record tabs, modals, detail page, and guidance', async () => {
    const overtimeTypeFetch = page.waitForResponse(
      (res) => res.url().includes('/api/service_attendance/overtime-type/fetch-all/') && res.status() === 200
    )
    await page.goto('/attendance/overtime', { waitUntil: 'domcontentloaded' })
    await overtimeTypeFetch

    await assertNoHorizontalOverflow(page, 'overtime type tab')
    await verifyGuideButtonOpensPanel(page, /Overtime/i)

    const addTypeBtn = page.getByRole('button', { name: /Add Overtime Type|Create/i }).first()
    if (await addTypeBtn.isVisible().catch(() => false)) {
      await addTypeBtn.click()
      const modal = page.locator('.modal.show').last()
      await assertModalFitsViewport(page, modal, 'CreateOvertimeTypeModal')
      expect(await modal.locator('form form').count()).toBe(0)
      await closeModalCleanly(page, modal)
    }

    const recordTab = page.getByRole('tab', { name: /Overtime Record|Records/i }).first()
    if (await recordTab.isVisible().catch(() => false)) {
      const recordFetch = page.waitForResponse(
        (res) => res.url().includes('/api/service_attendance/overtime-record/fetch-all/') && res.status() === 200
      )
      await recordTab.click()
      await recordFetch
      await assertNoHorizontalOverflow(page, 'overtime record tab')

      const firstRow = page.locator('tbody tr').first()
      if ((await firstRow.count()) > 0 && (await firstRow.locator('td').count()) > 1) {
        const detailPromise = page.waitForResponse(
          (res) =>
            res.url().includes('/api/service_attendance/overtime-record/') &&
            res.url().includes('/details/') &&
            res.status() === 200
        )
        await firstRow.click()
        await detailPromise
        await expect(page).toHaveURL(/\/attendance\/overtime-record\/\d+/)
        await assertNoHorizontalOverflow(page, 'overtime record detail')
        await verifyGuideButtonOpensPanel(page, /Overtime/i)
      }
    }
  })

  test('3. attendance-settings: load, settings modal tabs, dark mode contrast, and guidance', async () => {
    const apiPath = '/api/service_attendance/attendance-settings'
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${apiPath}/utils/`) && res.status() === 200
    )
    const settingsPromise = page.waitForResponse(
      (res) =>
        res.url().includes(`${apiPath}/get-attendance-settings/`) &&
        (res.status() === 200 || res.status() === 404)
    )

    await page.goto('/attendance/attendance-settings', { waitUntil: 'domcontentloaded' })
    await Promise.all([utilsPromise, settingsPromise])

    await assertNoHorizontalOverflow(page, 'attendance-settings')
    await verifyGuideButtonOpensPanel(page, /Attendance Settings/i)

    // Ensure LocationPunchWindows buttons do not regress to stark btn-light
    expect(await page.locator('.card-settings .btn-light').count()).toBe(0)

    const openSettingsBtn = page
      .getByRole('button', { name: /Edit Settings|Create Settings|Configure Attendance Settings/i })
      .first()
    if (await openSettingsBtn.isVisible().catch(() => false)) {
      await openSettingsBtn.click()
      const modal = page.locator('.modal.show').last()
      await assertModalFitsViewport(page, modal, 'AttendanceSettingsModal')
      expect(await modal.locator('form form').count()).toBe(0)

      for (const tabRegex of [/Working Days/i, /Validation/i, /Punch Window/i, /General/i]) {
        const tab = modal.getByRole('tab', { name: tabRegex }).first()
        if (await tab.isVisible().catch(() => false)) {
          await tab.click()
          await assertNoHorizontalOverflow(page, `AttendanceSettingsModal ${tabRegex}`)
        }
      }
      await closeModalCleanly(page, modal)
    }

    // Brief Dark Mode check on Attendance Settings cards/buttons
    const darkToggle = page.getByRole('button', { name: /Switch to Dark Mode/i }).first()
    if (await darkToggle.isVisible().catch(() => false)) {
      await darkToggle.click()
      await expect(page.locator('html')).toHaveAttribute('data-bs-theme', 'dark')
      await assertNoHorizontalOverflow(page, 'attendance-settings dark mode')
      const lightToggle = page.getByRole('button', { name: /Switch to Light Mode/i }).first()
      if (await lightToggle.isVisible().catch(() => false)) {
        await lightToggle.click()
      }
    }
  })

  test('4. attendance-reports: catalogue, report preview, responsiveness, and guidance', async () => {
    await page.goto('/attendance/attendance-reports', { waitUntil: 'domcontentloaded' })
    await expect(page.getByText(/Report Catalogue/i).locator('visible=true').first()).toBeVisible({
      timeout: 15000,
    })
    await page.waitForLoadState('networkidle')

    await assertNoHorizontalOverflow(page, 'attendance-reports catalogue')
    await verifyGuideButtonOpensPanel(page, /Attendance Reports/i)

    const firstCard = page.locator('.report-card').first()
    if (await firstCard.isVisible().catch(() => false)) {
      const previewPromise = page
        .waitForResponse((res) => res.url().includes('/api/service_attendance/reports/') && res.status() < 500)
        .catch(() => null)
      await firstCard.click()
      await previewPromise
      await page.waitForLoadState('networkidle')
      await assertNoHorizontalOverflow(page, 'attendance-reports preview')

      const backBtn = page.locator('.details-header-box').getByRole('button', { name: /Back/i }).first()
      if (await backBtn.isVisible().catch(() => false)) {
        await backBtn.click()
        await assertNoHorizontalOverflow(page, 'attendance-reports catalogue return')
      }
    }
  })

  test('5. Hygiene gate — zero page errors, zero Attendance API errors, zero React warnings', async () => {
    expect(pageErrors, `Page errors: ${pageErrors.join('\n')}`).toEqual([])
    expect(apiErrors, `API 4xx/5xx: ${apiErrors.join('\n')}`).toEqual([])
    expect(reactWarnings, `React DOM warnings: ${reactWarnings.join('\n')}`).toEqual([])
  })
})
