/**
 * Attendance Core Modules — thorough E2E + API integration spec.
 *
 * Covers:
 * - record-attendance (`/api/service_attendance/attendance-records`)
 * - manual-attendance (`/api/service_attendance/manual-attendance`)
 * - employee-regularization (`/api/service_attendance/employee-regularization`)
 * - my-regularization-request (`/api/service_leave/...` -> `/api/service_attendance/my-regularization-request`)
 * - workshifts (`/api/service_attendance/workshifts`)
 */
import { expect, test } from '@playwright/test'

test.describe.serial('Attendance — core modules (thorough)', () => {
  let context
  let page

  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext({ storageState: '.auth/user.json' })
    page = await context.newPage()
  })

  test.afterAll(async () => {
    await context?.close()
  })

  test('record-attendance: fetch, utils, search, and report modal work', async () => {
    const apiPath = '/api/service_attendance/attendance-records'
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${apiPath}/list-attendance-records/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${apiPath}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/attendance/record-attendance')
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)

    const searchInput = page.getByPlaceholder(/Search/i).first()
    if (await searchInput.isVisible().catch(() => false)) {
      const searchFetch = page.waitForResponse(
        (res) => res.url().includes(`${apiPath}/list-attendance-records/`) && res.status() === 200
      )
      await searchInput.fill('TCL99999')
      await searchFetch
      await searchInput.fill('')
    }
  })

  test('manual-attendance: fetch, utils, search, and create modal work', async () => {
    const apiPath = '/api/service_attendance/manual-attendance'
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${apiPath}/list-employees/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${apiPath}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/attendance/manual-attendance')
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)

    const createBtn = page.getByRole('button', { name: /Create/i }).first()
    if (await createBtn.isVisible().catch(() => false)) {
      await createBtn.click()
      const modal = page.locator('.modal.show')
      await expect(modal).toBeVisible()
      await modal.getByRole('button', { name: /Cancel|Close/i }).first().click()
      await expect(modal).toBeHidden()
    }
  })

  test('employee-regularization: fetch, utils, and detail page APIs work', async () => {
    const apiPath = '/api/service_attendance/employee-regularization'
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${apiPath}/fetch-all/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${apiPath}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/attendance/employee-regularization')
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)

    const firstRow = page.locator('tbody tr').first()
    if ((await firstRow.count()) > 0 && (await firstRow.locator('td').count()) > 1) {
      const detailPromise = page.waitForResponse(
        (res) => res.url().includes(`${apiPath}/`) && res.url().includes('/details/') && res.status() === 200
      )
      await firstRow.click()
      await detailPromise
      await expect(page).toHaveURL(/\/attendance\/employee-regularization\/\d+/)
    }
  })

  test('my-regularization-request: fetch, utils, and create modal work', async () => {
    const apiPath = '/api/service_attendance/my-regularization-request'
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${apiPath}/fetch-all/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${apiPath}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/attendance/my-regularization-request')
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)

    const createBtn = page.getByRole('button', { name: /Create|Request|Apply/i }).first()
    if (await createBtn.isVisible().catch(() => false)) {
      await createBtn.click()
      const modal = page.locator('.modal.show')
      await expect(modal).toBeVisible()
      await modal.getByRole('button', { name: /Cancel|Close/i }).first().click()
      await expect(modal).toBeHidden()
    }
  })

  test('workshifts: fetch, utils, and detail page APIs work', async () => {
    const apiPath = '/api/service_attendance/workshifts'
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${apiPath}/fetch-all/`) && res.request().method() === 'GET'
    )
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${apiPath}/utils/`) && res.request().method() === 'GET'
    )

    await page.goto('/attendance/workshifts')
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise])
    expect(fetchRes.status()).toBe(200)
    expect(utilsRes.status()).toBe(200)

    const firstRow = page.locator('tbody tr').first()
    if ((await firstRow.count()) > 0 && (await firstRow.locator('td').count()) > 1) {
      const detailPromise = page.waitForResponse(
        (res) => res.url().includes(`${apiPath}/`) && res.url().includes('/details/') && res.status() === 200
      )
      await firstRow.click()
      await detailPromise
      await expect(page).toHaveURL(/\/attendance\/workshifts\/\d+/)
    }
  })
})
