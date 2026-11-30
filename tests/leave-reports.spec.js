/**
 * Leave Reports — thorough E2E + API integration spec.
 */
import { expect, test } from '@playwright/test'

const API_PATH = '/api/service_leave_management/reports'

test.describe.serial('Leave management — leave reports (thorough)', () => {
  let context
  let page

  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext({ storageState: '.auth/user.json' })
    page = await context.newPage()
  })

  test.afterAll(async () => {
    await context?.close()
  })

  test('leave reports page and report APIs load cleanly', async () => {
    const apiResponses = []
    page.on('response', (res) => {
      if (res.url().includes(API_PATH) || res.url().includes('/api/service_leave_management/')) {
        apiResponses.push({ url: res.url(), status: res.status() })
      }
    })

    await page.goto('/leave-management/leave-reports')
    await expect(page.getByText(/Leave Report/i).first()).toBeVisible()

    // Wait briefly for initial report/utils requests to settle
    await page.waitForLoadState('networkidle')
    const failed = apiResponses.filter((r) => r.status >= 400)
    expect(failed).toEqual([])
  })
})
