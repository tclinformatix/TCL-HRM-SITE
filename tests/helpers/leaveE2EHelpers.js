/**
 * Shared E2E helpers for Leave Management multi-viewport Playwright specs.
 * Supports shared rotating-cookie sessions, responsiveness checks,
 * dark-mode contrast checks, guidance drawer checks, and hygiene gates.
 */
import { expect } from '@playwright/test'

export async function assertNoHorizontalOverflow(page, label) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(
    metrics.scrollWidth,
    `${label}: horizontal overflow detected (${metrics.scrollWidth} > ${metrics.innerWidth})`
  ).toBeLessThanOrEqual(metrics.innerWidth + 1)
}

export async function assertModalFitsViewport(page, modal, label) {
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

export async function assertNoDarkModeCardRegressions(container, label = 'container', { allowSharedDetailsCardText = true } = {}) {
  const isModal = await container.evaluate((el) => el.classList?.contains('modal') || el.classList?.contains('modal-content')).catch(() => false)
  const selector =
    isModal || !allowSharedDetailsCardText
      ? '.rounded.bg-light, .rounded-2.bg-light, .rounded-3.bg-light, .bg-white, .text-dark, .table-light, .btn-light'
      : '.rounded.bg-light, .rounded-2.bg-light, .rounded-3.bg-light, .bg-white, .table-light, .btn-light, .tab-pane .text-dark, .table .text-dark'
  const count = await container.locator(selector).count()
  expect(count, `${label}: found ${count} dark-mode regression class(es)`).toBe(0)
}

export async function closeModalCleanly(page, modal) {
  if (await modal.isVisible().catch(() => false)) {
    const closeBtn = modal.locator('button:has-text("Close"), button:has-text("Cancel"), .btn-close').first()
    if (await closeBtn.isVisible().catch(() => false)) {
      await Promise.race([
        modal.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {}),
        closeBtn.click({ timeout: 4000 }).catch(() => {}),
      ])
    }
    if (await modal.isVisible().catch(() => false)) {
      await page.keyboard.press('Escape')
    }
  }
  await expect(modal).toBeHidden({ timeout: 8000 })
  if ((await page.locator('.modal.show').count()) === 0) {
    await expect(page.locator('.modal-backdrop')).toHaveCount(0, { timeout: 5000 })
  }
}

export async function verifyGuideButtonOpensPanel(page, expectedTitleRegex = null) {
  const guideBtn = page
    .locator('button[aria-label*="guide" i], button[title*="guide" i], .guide-button')
    .locator('visible=true')
    .first()
  await expect(guideBtn).toBeVisible({ timeout: 10000 })
  await guideBtn.hover()
  await guideBtn.click()
  const panel = expectedTitleRegex
    ? page.locator('.offcanvas.show, [role="dialog"]').filter({ hasText: expectedTitleRegex }).first()
    : page.locator('.offcanvas.show, [role="dialog"]').first()
  await expect(panel).toBeVisible({ timeout: 15000 })
  await assertNoHorizontalOverflow(page, 'guidance panel')
  const closeBtn = panel.locator('.btn-close, button[aria-label*="Close" i]').first()
  if (await closeBtn.isVisible().catch(() => false)) {
    await closeBtn.click()
  } else {
    await page.keyboard.press('Escape')
  }
  await expect(panel).toBeHidden({ timeout: 8000 })
}

export async function verifyDarkModeOnPage(page, label, extraCheck = null) {
  const html = page.locator('html')
  const initialTheme = (await html.getAttribute('data-bs-theme')) || 'light'
  const wasDark = initialTheme === 'dark'

  if (!wasDark) {
    const darkToggle = page.locator('#light-dark-mode[title*="Dark Mode" i], button[title*="Switch to Dark Mode" i]').first()
    await expect(darkToggle).toBeVisible({ timeout: 5000 })
    await darkToggle.click()
  }
  await expect(html).toHaveAttribute('data-bs-theme', 'dark')
  await assertNoHorizontalOverflow(page, `${label} dark mode`)
  if (typeof extraCheck === 'function') {
    await extraCheck()
  }
  if (!wasDark) {
    const lightToggle = page.locator('#light-dark-mode[title*="Light Mode" i], button[title*="Switch to Light Mode" i]').first()
    await expect(lightToggle).toBeVisible({ timeout: 5000 })
    await lightToggle.click()
    await expect(html).toHaveAttribute('data-bs-theme', 'light')
  }
}

export async function openMoreActionsMenu(page) {
  const desktopTrack = page.locator('.slide-track-viewport.is-open').first()
  const openDrawer = page.locator('.slide-track-viewport.is-open, .mobile-secondary-actions').first()
  if (!(await openDrawer.isVisible().catch(() => false))) {
    const moreActionsBtn = page.getByRole('button', { name: /More Actions/i }).first()
    if (!(await moreActionsBtn.isVisible().catch(() => false))) return false
    await moreActionsBtn.click()
    await expect(openDrawer).toBeVisible({ timeout: 5000 })
  }

  // Wait for the desktop slide track CSS transition (~400ms) so action buttons finish moving past the trigger
  if (await desktopTrack.isVisible().catch(() => false)) {
    await desktopTrack
      .evaluate((el) => Promise.all((el.getAnimations?.() || []).map((anim) => anim.finished.catch(() => null))))
      .catch(() => null)
    await expect(openDrawer).toBeVisible({ timeout: 5000 })
  }
  return true
}

export async function closeMoreActionsIfOpen(page) {
  const closeDrawerBtn = page
    .locator('.mobile-secondary-actions')
    .locator('..')
    .locator('..')
    .locator('.btn-close')
    .first()
  if (await closeDrawerBtn.isVisible().catch(() => false)) {
    await closeDrawerBtn.click()
  }
}

export async function openModelHistoryAndClose(page, apiPath) {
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
    await closeMoreActionsIfOpen(page)
  }
}

export async function openRecordHistoryAndClose(page, apiPath, recordId) {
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
  const actionsBtn = page.locator('.details-header-box').getByRole('button', { name: /^Actions$|More Actions/i }).first()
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
    } else {
      await page.keyboard.press('Escape')
    }
  }
}

export async function openEditModalOnDetailsIfPresent(page) {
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

export async function clearSearchCleanly(page, searchInput, apiPath, suffix = 'fetch') {
  const clearSearchBtn = page.getByRole('button', { name: /Clear search/i }).first()
  const resetFetch = page
    .waitForResponse((res) => res.url().includes(`${apiPath}/${suffix}/`) && res.status() === 200, {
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

export async function createLeaveSession(browser, baseURL, testInfo, { ignoreApiError } = {}) {
  const projectUse = testInfo.project.use || {}
  const storagePath = projectUse.storageState || '.auth/user.json'
  const context = await browser.newContext({
    baseURL,
    storageState: storagePath,
    viewport: projectUse.viewport,
    isMobile: projectUse.isMobile,
    hasTouch: projectUse.hasTouch,
  })
  const page = await context.newPage()
  const pageErrors = []
  const apiErrors = []
  const reactWarnings = []

  await page.goto('/dashboards/analytics', { waitUntil: 'domcontentloaded' })
  await expect
    .poll(
      async () => {
        if (page.url().includes('/auth/')) return 'auth'
        const tok = await page.evaluate(() => sessionStorage.getItem('sec_access_token')).catch(() => null)
        return tok ? 'ok' : null
      },
      { timeout: 30000 }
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
      if (typeof ignoreApiError === 'function' && ignoreApiError(res)) return
      apiErrors.push(`${res.status()} ${res.request().method()} ${res.url()}`)
    }
  })

  return { context, page, storagePath, pageErrors, apiErrors, reactWarnings }
}

export async function syncAndCloseSession(session) {
  if (!session) return
  await session.context?.storageState({ path: session.storagePath }).catch(() => {})
  await session.context?.close()
}

export function assertHygieneGate(session) {
  expect(session.pageErrors, `Page errors: ${session.pageErrors.join('\n')}`).toEqual([])
  expect(session.apiErrors, `API 4xx/5xx: ${session.apiErrors.join('\n')}`).toEqual([])
  expect(session.reactWarnings, `React DOM warnings: ${session.reactWarnings.join('\n')}`).toEqual([])
}
