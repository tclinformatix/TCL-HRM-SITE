import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { beforeEach, describe, expect, it, vi } from 'vitest'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

/** A new tab: no token is stored until the first request refreshes the session. */
const session = vi.hoisted(() => ({ ready: false }))
const fetchPermissionData = vi.hoisted(() => vi.fn())

vi.mock('@/utils/secureTokenManager', () => ({
  authManager: {
    isSuperUser: () => session.ready,
    getTokenPayload: () => (session.ready ? { user_id: 1, super_user: true } : null),
    hasSessionHint: () => true,
    getAccessToken: () => (session.ready ? 'token' : null),
    getRawAccessToken: () => (session.ready ? 'token' : null),
    getValidAccessToken: async () => {
      session.ready = true
      return 'token'
    },
  },
  handleSessionExpired: vi.fn(),
}))
vi.mock('@/utils/permissionSession', () => ({
  checkPermissionVersion: vi.fn(),
  fetchPermissionData,
  isAuthRoute: () => false,
  subscribePermissionChanges: () => () => {},
}))

/** Mount a hook and return a ref to its latest value, once its effects have settled. */
const mount = async (useHook) => {
  const latest = {}
  const Probe = () => {
    latest.current = useHook()
    return null
  }
  await act(async () => {
    createRoot(document.createElement('div')).render(<Probe />)
  })
  return latest
}

beforeEach(() => {
  session.ready = false
  fetchPermissionData.mockReset().mockResolvedValue({ feature_permissions: {}, results: [] })
  vi.stubGlobal('localStorage', { getItem: (key) => (key === 'username' ? 'admin' : null) })
})

const leaves = (items) =>
  items.flatMap((item) => (item.children?.length ? leaves(item.children) : item.isTitle ? [] : [item.key]))

describe('a superuser opening a new tab', () => {
  it('gets the whole menu, not only their explicit grants', async () => {
    const { useMenuPermissions } = await import('@/hooks/useMenuPermissions')
    const result = await mount(useMenuPermissions)
    expect(result.current.initialized).toBe(true)

    expect(fetchPermissionData).not.toHaveBeenCalled()
    expect(result.current.hasMenuPermission('payroll-record-management')).toBe(true)
    expect(leaves(result.current.filteredMenuItems).length).toBeGreaterThan(50)
  })

  it('is granted page permissions without asking HRM', async () => {
    const { usePermissions } = await import('@/hooks/usePermissions')
    const result = await mount(usePermissions)
    let single
    await act(async () => {
      single = await result.current.checkMultiplePermissions('payroll-run-management', ['view'])
    })
    expect(single).toEqual({ view: true })

    session.ready = false
    let bulk
    await act(async () => {
      bulk = await result.current.checkBulkPermissions({ 'bank-advice': ['view', 'export'] })
    })
    expect(bulk).toEqual({ 'bank-advice': { view: true, export: true } })
    expect(fetchPermissionData).not.toHaveBeenCalled()
  })
})
