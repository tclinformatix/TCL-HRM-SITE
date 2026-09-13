'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import BaseURL from '@/components/utils/BaseURL'
import { authenticatedFetch } from '@/utils/secureTokenManager'
import useDashboardQuery, { invalidateDashboard } from '@/hooks/useDashboardQuery'

const MANIFEST = '/api/dashboard/manifest/'
const PREFERENCES = '/api/dashboard/preferences/'

/**
 * The workspace's one bootstrap call.
 *
 * Everything the shell needs to draw itself before any widget loads: which tabs
 * this user gets, which widgets are in them, which host serves each one, what
 * they may download, which companies and locations they may filter by, and
 * where they left off.
 *
 * The tab list is never hardcoded here. It comes from the backend, computed
 * from the caller's permission set, so a tab cannot be rendered and then found
 * to be empty -- and a tab the caller may not see is not named in the response
 * at all.
 */
export function useDashboardManifest({ company, location } = {}) {
  const [savingPreference, setSavingPreference] = useState(false)

  const query = useDashboardQuery({
    endpoint: MANIFEST,
    service: 'hrm',
    params: { company, location },
    // Role changes bump a global permission version that retires every cached
    // manifest at once; refetching on focus is what picks that up in a tab that
    // has been open since before the change.
    refreshOnFocus: true,
  })

  // The manifest is keyed by company and location, so changing either produces a
  // key with nothing cached behind it. Without this, the shell would see "no
  // data yet", fall back to its loading state, and unmount the entire tab --
  // which remounts every widget inside it and refetches data that had not
  // changed. Holding the last good copy is what makes a filter change a
  // background refresh rather than a blank page.
  const lastGood = useRef(null)
  useEffect(() => {
    if (query.data) lastGood.current = query.data
  }, [query.data])

  const manifest = query.data || lastGood.current
  const tabs = useMemo(() => manifest?.tabs || [], [manifest])

  /**
   * Persist the landing tab.
   *
   * Server-side rather than in `localStorage` so it follows the user between
   * devices, and so the backend can drop a remembered tab the user has since
   * lost access to instead of stranding them on an empty screen.
   */
  const saveDefaultTab = useCallback(async (tabKey) => {
    setSavingPreference(true)
    try {
      const response = await authenticatedFetch(`${BaseURL.replace(/\/+$/, '')}${PREFERENCES}`, {
        method: 'PUT',
        body: JSON.stringify({ default_tab: tabKey }),
      })
      if (!response.ok) return false
      // The preference row's timestamp is part of the manifest ETag, so the
      // cached copy is now wrong about `default_tab`.
      invalidateDashboard(MANIFEST)
      return true
    } catch {
      return false
    } finally {
      setSavingPreference(false)
    }
  }, [])

  return {
    manifest,
    tabs,
    approvals: manifest?.approvals || null,
    scope: manifest?.scope || null,
    preferences: manifest?.preferences || null,
    defaultTab: manifest?.default_tab || '',
    user: manifest?.user || null,
    status: query.status,
    error: query.error,
    // Only the very first load is a loading state. Refetching under a manifest
    // we already have is a refresh, and the page stays on screen.
    isLoading: query.isLoading && !manifest,
    isRefreshing: query.isRefreshing || (query.isLoading && Boolean(manifest)),
    refetch: query.refetch,
    saveDefaultTab,
    savingPreference,
  }
}

export default useDashboardManifest
