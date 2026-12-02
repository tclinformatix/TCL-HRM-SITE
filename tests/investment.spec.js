/**
 * Investment Management Modules — comprehensive E2E + API + Responsive + Dark-Mode + Zero-Warning spec.
 *
 * Uses a single shared browser context (`test.describe.serial`) so the
 * HttpOnly `hrm_refresh` cookie rotation and `sessionStorage` access token
 * stay in sync across all tests in the suite.
 *
 * Covers:
 * - employee-investment-management (`/investment/employee-investment-management` + `[id]` + modals + guidance + history)
 * - my-investment-requests (`/investment/my-investment-requests` + `[id]` + modals + guidance + history)
 * - Dark mode parity (zero `.bg-light` / `.text-dark` regressions) and Zod v4 client validation toast checks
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
  await expect(guideBtn).toBeVisible({ timeout: 8000 })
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

async function openEditModalIfPresent(page) {
  const directEditBtn = page.locator('.details-header-box').getByRole('button', { name: /^Edit$/i }).first()
  if (await directEditBtn.isVisible().catch(() => false)) {
    await directEditBtn.click()
    return true
  }
  const actionsBtn = page.locator('.details-header-box').getByRole('button', { name: /^Actions$|More Actions/i }).first()
  if (await actionsBtn.isVisible().catch(() => false)) {
    await actionsBtn.click()
    const editItem = page
      .locator('.dropdown-menu.show .dropdown-item, .dropdown-menu.show button, [role="menu"] button')
      .filter({ hasText: /^Edit$/i })
      .first()
    if (await editItem.isVisible().catch(() => false)) {
      await editItem.click()
      return true
    }
    await page.keyboard.press('Escape')
  }
  return false
}

async function verifyDarkModeOnPage(page, label) {
  const darkToggle = page.getByRole('button', { name: /Switch to Dark Mode/i }).first()
  if (!(await darkToggle.isVisible().catch(() => false))) return
  await darkToggle.click()
  await expect(page.locator('html')).toHaveAttribute('data-bs-theme', 'dark')
  await assertNoHorizontalOverflow(page, `${label} dark mode`)
  const lightToggle = page.getByRole('button', { name: /Switch to Light Mode/i }).first()
  if (await lightToggle.isVisible().catch(() => false)) {
    await lightToggle.click()
    await expect(page.locator('html')).toHaveAttribute('data-bs-theme', 'light')
  }
}

test.describe.serial('Investment Management modules (thorough)', () => {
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

  test('1. employee-investment-management: list, guidance, create modal validation, history, dark mode, and detail', async () => {
    const apiPath = '/api/employee/employee/employee-investment-management'
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${apiPath}/fetch/`) && res.request().method() === 'GET'
    )

    await page.goto('/investment/employee-investment-management', { waitUntil: 'domcontentloaded' })
    const fetchRes = await fetchPromise
    expect(fetchRes.status()).toBe(200)

    await assertNoHorizontalOverflow(page, 'employee-investment-management list')
    await verifyGuideButtonOpensPanel(page, /Employee Investment Management/i)
    await verifyDarkModeOnPage(page, 'employee-investment-management list')

    // Search + clear
    const searchInput = page.getByPlaceholder(/Search/i).first()
    if (await searchInput.isVisible().catch(() => false)) {
      const searchFetch = page.waitForResponse(
        (res) => res.url().includes(`${apiPath}/fetch/`) && res.status() === 200
      )
      await searchInput.fill('TCL99999')
      await searchFetch
      const clearSearchBtn = page.getByRole('button', { name: /Clear search/i }).first()
      const resetFetch = page
        .waitForResponse((res) => res.url().includes(`${apiPath}/fetch/`) && res.status() === 200, {
          timeout: 3000,
        })
        .catch(() => null)
      if (await clearSearchBtn.isVisible().catch(() => false)) {
        await clearSearchBtn.click()
      } else {
        await searchInput.fill('')
      }
      await resetFetch
      await page.waitForTimeout(400)
    }

    // Create modal check + Zod v4 client validation check
    const createBtn = page
      .getByRole('button', { name: /Create Employee Investment|Create Investment|Create/i })
      .first()
    if (await createBtn.isVisible().catch(() => false)) {
      await createBtn.click()
      const modal = page.locator('.modal.show').last()
      await assertModalFitsViewport(page, modal, 'CreateEmployeeInvestmentManagementModal')
      expect(await modal.locator('form form').count()).toBe(0)
      expect(
        await modal.locator('[data-guide="employee-investment-management.create.field.employee"]').count()
      ).toBeGreaterThan(0)
      expect(await modal.locator('.rounded.bg-light, .text-dark').count()).toBe(0)

      const submitBtn = modal.getByRole('button', { name: /Save Investment/i }).first()
      if (await submitBtn.isVisible().catch(() => false)) {
        await submitBtn.click()
        await expect(modal.getByText(/Employee selection is required\./i)).toBeVisible({ timeout: 5000 })
        await expect(modal.getByText(/Investment amount must be a number\./i)).toBeVisible({ timeout: 5000 })
        expect(await modal.innerText()).not.toMatch(/Invalid input:\s*expected/i)
      }
      await closeModalCleanly(page, modal)
    }

    await openModelHistoryAndClose(page, apiPath)

    // Detail page + guidance + edit modal + record history (when a record exists)
    const firstRow = page.locator('tbody tr').first()
    if ((await firstRow.count()) > 0 && (await firstRow.locator('td').count()) > 1) {
      const detailPromise = page.waitForResponse(
        (res) => res.url().includes(`${apiPath}/`) && res.url().includes('/details/') && res.status() === 200
      )
      await firstRow.locator('td').first().click()
      await detailPromise
      await expect(page).toHaveURL(/\/investment\/employee-investment-management\/\d+/)
      const recordId = page.url().match(/\/employee-investment-management\/(\d+)/)?.[1]

      await assertNoHorizontalOverflow(page, 'employee-investment-management detail')
      await expect(
        page.locator('[data-guide="employee-investment-management/detail.stats"]')
      ).toBeVisible({ timeout: 5000 })
      await expect(
        page.locator('[data-guide="employee-investment-management/detail.overview"]')
      ).toBeVisible({ timeout: 5000 })
      await verifyGuideButtonOpensPanel(page, /Employee Investment Details/i)
      await verifyDarkModeOnPage(page, 'employee-investment-management detail')

      if (recordId) await openRecordHistoryAndClose(page, apiPath, recordId)

      if (await openEditModalIfPresent(page)) {
        const editModal = page.locator('.modal.show').last()
        await assertModalFitsViewport(page, editModal, 'EditEmployeeInvestmentManagementModal')
        expect(await editModal.locator('form form').count()).toBe(0)
        expect(await editModal.locator('.rounded.bg-light, .text-dark').count()).toBe(0)
        expect(
          await editModal
            .locator('[data-guide="employee-investment-management/detail.edit.field.investment_amount"]')
            .count()
        ).toBeGreaterThan(0)
        await closeModalCleanly(page, editModal)
      }
    }
  })

  test('2. my-investment-requests: list, guidance, create modal validation, dark mode, and detail', async () => {
    const apiPath = '/api/employee/employee/employee-investment-requests'
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${apiPath}/fetch/`) && res.request().method() === 'GET'
    )

    await page.goto('/investment/my-investment-requests', { waitUntil: 'domcontentloaded' })
    const fetchRes = await fetchPromise
    expect(fetchRes.status()).toBe(200)

    await assertNoHorizontalOverflow(page, 'my-investment-requests list')
    await verifyGuideButtonOpensPanel(page, /My Investment Requests/i)
    await verifyDarkModeOnPage(page, 'my-investment-requests list')

    // Create modal check + Zod v4 client validation check
    const createBtn = page
      .getByRole('button', { name: /Create Investment Request|Create Request|Create/i })
      .first()
    if (await createBtn.isVisible().catch(() => false)) {
      await createBtn.click()
      const modal = page.locator('.modal.show').last()
      await assertModalFitsViewport(page, modal, 'CreateEmployeeInvestmentRequestModal')
      expect(await modal.locator('form form').count()).toBe(0)
      expect(
        await modal.locator('[data-guide="employee-investment-request.create.field.investment_amount"]').count()
      ).toBeGreaterThan(0)
      expect(await modal.locator('.rounded.bg-light, .text-dark').count()).toBe(0)

      const submitBtn = modal.getByRole('button', { name: /Submit Request/i }).first()
      if (await submitBtn.isVisible().catch(() => false)) {
        await submitBtn.click()
        await expect(modal.getByText(/Investment type is required\./i)).toBeVisible({ timeout: 5000 })
        await expect(modal.getByText(/Investment amount must be a number\./i)).toBeVisible({ timeout: 5000 })
        expect(await modal.innerText()).not.toMatch(/Invalid input:\s*expected/i)
      }
      await closeModalCleanly(page, modal)
    }

    // Detail page + guidance + edit modal + record history (when a record exists)
    const firstRow = page.locator('tbody tr').first()
    if ((await firstRow.count()) > 0 && (await firstRow.locator('td').count()) > 1) {
      const detailPromise = page.waitForResponse(
        (res) => res.url().includes(`${apiPath}/`) && res.url().includes('/details/') && res.status() === 200
      )
      await firstRow.locator('td').first().click()
      await detailPromise
      await expect(page).toHaveURL(/\/investment\/my-investment-requests\/\d+/)
      const recordId = page.url().match(/\/my-investment-requests\/(\d+)/)?.[1]

      await assertNoHorizontalOverflow(page, 'my-investment-requests detail')
      await expect(
        page.locator('[data-guide="employee-investment-request/detail.stats"]')
      ).toBeVisible({ timeout: 5000 })
      await expect(
        page.locator('[data-guide="employee-investment-request/detail.overview"]')
      ).toBeVisible({ timeout: 5000 })
      await verifyGuideButtonOpensPanel(page, /My Investment Request Details/i)
      await verifyDarkModeOnPage(page, 'my-investment-requests detail')

      if (recordId) await openRecordHistoryAndClose(page, apiPath, recordId)

      if (await openEditModalIfPresent(page)) {
        const editModal = page.locator('.modal.show').last()
        await assertModalFitsViewport(page, editModal, 'EditEmployeeInvestmentRequestModal')
        expect(await editModal.locator('form form').count()).toBe(0)
        expect(await editModal.locator('.rounded.bg-light, .text-dark').count()).toBe(0)
        expect(
          await editModal
            .locator('[data-guide="employee-investment-request/detail.edit.field.investment_amount"]')
            .count()
        ).toBeGreaterThan(0)
        await closeModalCleanly(page, editModal)
      }
    }
  })

  test('3. Hygiene gate — zero page errors, zero Investment API errors, zero React warnings', async () => {
    expect(pageErrors, `Page errors: ${pageErrors.join('\n')}`).toEqual([])
    expect(apiErrors, `API 4xx/5xx: ${apiErrors.join('\n')}`).toEqual([])
    expect(reactWarnings, `React DOM warnings: ${reactWarnings.join('\n')}`).toEqual([])
  })
})
