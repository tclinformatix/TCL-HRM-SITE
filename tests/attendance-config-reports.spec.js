/**
 * Attendance Config & Reports Modules — thorough E2E + API integration spec.
 *
 * Covers:
 * - holiday (company-holiday & employee-specific-holiday tabs)
 * - overtime (overtime-type & overtime-record tabs)
 * - attendance-settings (`/api/service_attendance/attendance-settings`)
 * - attendance-reports (`/api/service_attendance/reports`)
 */
import { expect, test } from '@playwright/test'

test.describe.serial('Attendance — config & reports modules (thorough)', () => {
  let context
  let page

  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext({ storageState: '.auth/user.json' })
    page = await context.newPage()
  })

  test.afterAll(async () => {
    await context?.close()
  })

  test('holiday: company-holiday and employee-specific-holiday tabs load cleanly', async () => {
    const companyHolidayFetch = page.waitForResponse(
      (res) => res.url().includes('/api/service_attendance/company-holiday/fetch-all/') && res.status() === 200
    )
    await page.goto('/attendance/holiday')
    await companyHolidayFetch

    const empHolidayTab = page.getByRole('tab', { name: /Employee.*Holiday|Specific/i }).first()
    if (await empHolidayTab.isVisible().catch(() => false)) {
      const empHolidayFetch = page.waitForResponse(
        (res) =>
          res.url().includes('/api/service_attendance/employee-specific-holiday/fetch/') &&
          res.status() === 200
      )
      await empHolidayTab.click()
      await empHolidayFetch
    }
  })

  test('overtime: overtime-type and overtime-record tabs load cleanly', async () => {
    const overtimeTypeFetch = page.waitForResponse(
      (res) => res.url().includes('/api/service_attendance/overtime-type/fetch-all/') && res.status() === 200
    )
    await page.goto('/attendance/overtime')
    await overtimeTypeFetch

    const recordTab = page.getByRole('tab', { name: /Overtime Record|Records/i }).first()
    if (await recordTab.isVisible().catch(() => false)) {
      const recordFetch = page.waitForResponse(
        (res) => res.url().includes('/api/service_attendance/overtime-record/fetch-all/') && res.status() === 200
      )
      await recordTab.click()
      await recordFetch
    }
  })

  test('attendance-settings: utils and settings APIs load cleanly', async () => {
    const apiPath = '/api/service_attendance/attendance-settings'
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${apiPath}/utils/`) && res.status() === 200
    )
    const settingsPromise = page.waitForResponse(
      (res) => res.url().includes(`${apiPath}/get-attendance-settings/`) && res.status() === 200
    )

    await page.goto('/attendance/attendance-settings')
    await Promise.all([utilsPromise, settingsPromise])
  })

  test('attendance-reports: page and report APIs load cleanly', async () => {
    const apiResponses = []
    page.on('response', (res) => {
      if (res.url().includes('/api/service_attendance/')) {
        apiResponses.push({ url: res.url(), status: res.status() })
      }
    })

    await page.goto('/attendance/attendance-reports')
    await expect(page.getByText(/Attendance Report/i).first()).toBeVisible()
    await page.waitForLoadState('networkidle')

    const failed = apiResponses.filter((r) => r.status >= 400)
    expect(failed).toEqual([])
  })
})
