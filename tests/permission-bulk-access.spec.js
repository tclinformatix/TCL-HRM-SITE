/**
 * Bulk access, default permissions and hierarchical permission search.
 *
 * Runs against the dev server with the saved session in `.auth/user.json`
 * (a user holding employee-permissions / role-permissions grant-all and
 * revoke-all, and default-permissions view + update — e.g. TCL10001).
 *
 * Needs `npm i -D @playwright/test`; it is not a dependency of this repo yet.
 *
 * Every write here targets a throwaway role created by the test and removed at
 * the end. The "all employees" flow is exercised only up to the typed
 * confirmation and then cancelled — it is never submitted.
 */
import { expect, test, withSharedSession } from './helpers/session'

import { API, authHeaders } from './helpers/auth'

const ROLE_NAME = `E2E Bulk ${Date.now()}`

test.describe('Permission management — bulk access', () => {
  let roleId

  test.beforeAll(async ({ browser }) => {
    roleId = await withSharedSession(browser, async (page) => {
      await page.goto('/permissions/role-management')
      const response = await page.request.post(`${API}/api/service_permission/role/create/`, {
        headers: await authHeaders(page),
        data: { name: ROLE_NAME, description: 'Disposable role for the bulk access spec' },
      })
      expect(response.ok(), await response.text()).toBeTruthy()
      return (await response.json()).id
    })
  })

  test.afterAll(async ({ browser }) => {
    if (!roleId) return
    await withSharedSession(browser, async (page) => {
      await page.goto('/permissions/role-management')
      await page.request.delete(`${API}/api/service_permission/role/${roleId}/delete/`, {
        headers: await authHeaders(page),
      })
    })
  })

  test('searching a parent feature lists its children', async ({ page }) => {
    // The grid is on the Permissions tab; the page opens on Summary.
    await page.goto(`/permissions/role-management/${roleId}?tab=permissions`)
    await page.getByPlaceholder(/search by feature or action/i).fill('dashboard')

    const table = page.locator('.matrix-table')
    await expect(table.getByText('hr-analytics', { exact: true })).toBeVisible()
    await expect(table.getByText('my-attendance-report', { exact: true })).toBeVisible()
    await expect(page.getByText(/matches? · \d+ rows? with children/)).toBeVisible()
  })

  test('a staged edit survives changing the search', async ({ page }) => {
    await page.goto(`/permissions/role-management/${roleId}?tab=permissions`)
    const search = page.getByPlaceholder(/search by feature or action/i)
    await search.fill('hr-analytics')
    await page.locator('.matrix-table td.matrix-cell button[title="Not granted"]').first().click()
    await expect(page.getByText('1 unsaved change')).toBeVisible()

    await search.fill('my-leave')
    await expect(page.getByText('1 unsaved change (1 hidden by search)')).toBeVisible()
    await page.getByRole('button', { name: 'Discard' }).click()
  })

  test('grant all, revoke all and undo on a role', async ({ page }) => {
    await page.goto(`/permissions/role-management/${roleId}`)

    await page.getByRole('button', { name: 'Grant all' }).click()
    const dialog = page.locator('.modal.show')
    await expect(dialog.getByText(/will hold all \d+ permissions/)).toBeVisible()
    await dialog.locator('.modal-footer').getByRole('button', { name: /Grant all/ }).click()
    await expect(page.getByText(/Restore point #\d+ saved/)).toBeVisible()
    // The window closes itself on success; its own "Revoke all" tab is still
    // on screen while it fades.
    await expect(dialog).toHaveCount(0)

    await page.locator('button', { hasText: 'Revoke all' }).first().click()
    await expect(dialog.locator('.modal-footer').getByRole('button', { name: /Revoke all/ })).toBeDisabled()
    await dialog.locator('input.form-control').first().fill('Spec clean-up')
    await dialog.locator('.modal-footer').getByRole('button', { name: /Revoke all/ }).click()
    await expect(page.getByText(/Revoked all permissions from 1 role/)).toBeVisible()

    await page.goto('/permissions/role-management')
    const log = page.locator('.card', { hasText: 'Role bulk access operations' })
    await log.getByText('Role bulk access operations').click()
    await log.getByRole('button', { name: 'Undo' }).first().click()
    await page.locator('.modal.show .modal-footer').getByRole('button', { name: /Undo/ }).click()
    await expect(page.getByText(/Operation #\d+ undone/)).toBeVisible()
  })

  test('revoking from everyone needs the typed phrase', async ({ page }) => {
    await page.goto('/permissions/employee-permissions')
    await page.getByRole('button', { name: 'Revoke all' }).first().click()

    const dialog = page.locator('.modal.show')
    const submit = dialog.locator('.modal-footer').getByRole('button', { name: /Revoke all/ })
    await expect(dialog.getByText('Your own account')).toBeVisible()

    await dialog.locator('input.form-control').first().fill('Spec — never submitted')
    await expect(submit).toBeDisabled()
    await dialog.locator('input.form-control').nth(1).fill('revoke all')
    await expect(submit).toBeDisabled()
    await dialog.locator('input.form-control').nth(1).fill('REVOKE ALL')
    await expect(submit).toBeEnabled()

    await dialog.getByRole('button', { name: 'Cancel' }).click()
  })

  test('default permissions page shows coverage and the grid', async ({ page }) => {
    await page.goto('/permissions/default-permissions')
    await expect(page.getByText('Default permissions', { exact: true })).toBeVisible()
    await expect(page.getByText('System role')).toBeVisible()
    await expect(page.getByText('Access Summary')).toBeVisible()
  })
})
