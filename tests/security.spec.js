/**
 * Browser-level checks for the auth and permission hardening.
 *
 * Runs against the dev server; the signed-in tests use the session saved by
 * `auth.setup.js` (set E2E_USERNAME / E2E_PASSWORD). Backend failures are
 * simulated with `page.route`, so nothing here changes data.
 */
import { EMPTY, expect, signIn, test } from './helpers/session'
import { API, accessToken } from './helpers/auth'

const FEATURE_PERMISSIONS = '**/api/service_permission/permission-check/feature-permissions/**'
const BULK_CHECK = '**/api/service_permission/permission-check/bulk-check/'
const VERSION = '**/api/service_permission/permission-check/version/'

test.describe('security headers', () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test('pages carry the security headers', async ({ page }) => {
    const response = await page.goto('/auth/sign-in')
    const headers = response.headers()
    expect(headers['x-frame-options']).toBe('SAMEORIGIN')
    expect(headers['x-content-type-options']).toBe('nosniff')
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin')
    expect(headers['content-security-policy']).toContain("object-src 'none'")
    expect(headers['content-security-policy']).toContain("frame-ancestors 'self'")
    expect(headers['x-powered-by']).toBeUndefined()
  })

  test('the removed NextAuth route is gone', async ({ request }) => {
    const response = await request.get('/api/auth/session')
    expect(response.status()).toBe(404)
  })
})

test.describe('sign-in redirect', () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test('a javascript: redirectTo never runs', async ({ page }) => {
    test.skip(!process.env.E2E_USERNAME || !process.env.E2E_PASSWORD, 'needs E2E credentials')
    let dialog = false
    page.on('dialog', async (d) => {
      dialog = true
      await d.dismiss()
    })
    await page.goto(`/auth/sign-in?redirectTo=${encodeURIComponent('javascript:alert(document.cookie)')}`)
    await page.getByPlaceholder(/employee id|email/i).fill(process.env.E2E_USERNAME)
    await page.getByPlaceholder(/password/i).fill(process.env.E2E_PASSWORD)
    await page.getByRole('button', { name: /sign in|log in/i }).click()
    await page.waitForURL((url) => url.pathname === '/dashboards/analytics', { timeout: 30000 })
    expect(dialog).toBe(false)
  })
})

test.describe('signed-in session', () => {
  test('no token or identity secret is left in localStorage', async ({ page }) => {
    await accessToken(page)
    const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }))
    expect(stored).not.toMatch(/eyJ[\w-]+\.[\w-]+\.[\w-]+/) // no JWT of any kind
    expect(stored).not.toContain('_backup_sec_')
    expect(stored).not.toContain('sec_stable_fp')
  })

  test('the refresh cookie cannot be read by page scripts', async ({ page }) => {
    await accessToken(page)
    // The refresh cookie is scoped to the auth endpoints (HRM AUTH_REFRESH_COOKIE_PATH).
    const cookies = await page.context().cookies(`${API}/api/auth/token/refresh/`)
    const refresh = cookies.find((c) => c.name === 'hrm_refresh')
    expect(refresh, 'HRM should set the refresh cookie').toBeTruthy()
    expect(refresh.httpOnly).toBe(true)
    const visible = await page.evaluate(() => document.cookie)
    expect(visible).not.toContain('hrm_refresh')
  })


  test('a permission change is picked up without a reload', async ({ page }) => {
    let version = 1
    let menuLoads = 0
    await page.route(VERSION, (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ version }) }),
    )
    page.on('request', (request) => {
      if (request.url().includes('/permission-check/feature-permissions/')) menuLoads += 1
    })

    await page.goto('/dashboards/analytics')
    await expect.poll(() => menuLoads).toBeGreaterThan(0)
    const before = menuLoads

    version = 2
    // Focus triggers the version check immediately (it also runs every minute).
    await page.evaluate(() => window.dispatchEvent(new Event('focus')))
    await expect.poll(() => menuLoads, { timeout: 15000 }).toBeGreaterThan(before)
  })

  test('the permission API answers only for the signed-in user', async ({ page, request }) => {
    const token = await accessToken(page)
    const response = await request.post(`${API}/api/service_permission/permission-check/bulk-check/`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { user_name: 'admin', checks: [{ feature_name: 'employee-list', action_name: 'view' }] },
    })
    expect(response.ok()).toBeTruthy()
    const body = await response.json()
    expect(body.user).not.toBe('admin')
  })

  test('service endpoints refuse unsigned calls', async ({ request }) => {
    for (const path of [
      'permission-check/check-permission/',
      'permission-check/get-user-permissions/',
      'permission-check/get-users-with-permission/',
      'permission-check/get-user-companies-locations/',
      'feature/sync-registry/',
      'feature/bulk-create/',
    ]) {
      const response = await request.post(`${API}/api/service_permission/${path}`, { data: { user_id: 'admin' } })
      expect([401, 403], path).toContain(response.status())
    }
  })

})

// Signing out revokes the whole login, so these tests sign in on their own
// rather than spend the session the other specs share.
test.describe('signing out', () => {
  test.use({ storageState: EMPTY })
  test.beforeEach(async ({ page }) => signIn(page))

  test('failing to load permissions signs the user out', async ({ page }) => {
    await page.route(FEATURE_PERMISSIONS, (route) => route.fulfill({ status: 500, body: '{}' }))
    await page.route(BULK_CHECK, (route) => route.fulfill({ status: 500, body: '{}' }))
    await page.goto('/dashboards/analytics')
    await page.waitForURL(/\/auth\/sign-in/, { timeout: 30000 })
    await expect(page.getByText(/couldn't load your permissions/i)).toBeVisible()
    expect(await page.evaluate(() => sessionStorage.getItem('sec_access_token'))).toBeNull()
  })

  test('a 403 from the permission API signs the user out at once', async ({ page }) => {
    await page.route(FEATURE_PERMISSIONS, (route) => route.fulfill({ status: 403, body: '{}' }))
    await page.goto('/dashboards/analytics')
    await page.waitForURL(/\/auth\/sign-in/, { timeout: 15000 })
  })

  test('logout ends the session everywhere in the browser', async ({ page }) => {
    await accessToken(page)
    // The avatar toggle has no accessible name, only the user's initial.
    await page.locator('#page-header-user-dropdown').click()
    await page.getByRole('button', { name: 'Logout' }).click()
    await page.waitForURL(/\/auth\/sign-in/, { timeout: 15000 })
    expect(await page.evaluate(() => sessionStorage.getItem('sec_access_token'))).toBeNull()
    expect(await page.evaluate(() => localStorage.getItem('super_user'))).toBeNull()
    // The refresh cookie was revoked: a refresh now fails.
    const refresh = await page.evaluate(async (api) => {
      const r = await fetch(`${api}/api/auth/token/refresh/`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        body: '{}',
      })
      return r.status
    }, API)
    expect(refresh).toBe(401)
  })
})
