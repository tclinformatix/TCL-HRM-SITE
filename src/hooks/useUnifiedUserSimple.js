// hooks/useUnifiedUserSimple.js
import { useState, useEffect, useCallback } from 'react'
import unifiedUserAPI from '@/utils/unifiedUserApi'
import { usePathname } from 'next/navigation'

export const useUnifiedUserSimple = (options = {}) => {
  const pathname = usePathname()
  const { autoFetch = true, updateBranding = true, onError = null } = options

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [authSignature, setAuthSignature] = useState('')

  const getAuthSignature = useCallback(() => {
    if (typeof window === 'undefined') return 'server'
    const superUser = localStorage.getItem('super_user') || 'false'
    const employeeId = localStorage.getItem('employee_id') || ''
    const username = localStorage.getItem('username') || ''
    return `${superUser}|${employeeId}|${username}`
  }, [])

  const fetchUserData = useCallback(
    async (forceRefresh = false) => {
      try {
        setLoading(true)
        setError(null)

        const unifiedData = await unifiedUserAPI.getUserWithCompanyDetails(forceRefresh)
        setData(unifiedData)

        // Update page branding if enabled
        if (updateBranding) {
          unifiedUserAPI.updatePageBranding(unifiedData)
        }

        return unifiedData
      } catch (err) {
        // console.error('Error fetching unified user data:', err);
        setError(err.message || 'Failed to fetch user data')

        if (onError) {
          onError(err)
        }

        throw err
      } finally {
        setLoading(false)
      }
    },
    [updateBranding, onError],
  )

  const refreshData = useCallback(() => {
    return fetchUserData(true)
  }, [fetchUserData])

  const clearCache = useCallback(() => {
    unifiedUserAPI.clearCache()
    setData(null)
  }, [])

  // Get cached data on mount
  useEffect(() => {
    const cachedData = unifiedUserAPI.getCachedData()
    if (cachedData) {
      setData(cachedData)
      setLoading(false)

      if (updateBranding) {
        unifiedUserAPI.updatePageBranding(cachedData)
      }
    }
  }, [updateBranding])

  // Auto-fetch if enabled
  useEffect(() => {
    if (autoFetch && !data) {
      fetchUserData()
    }
  }, [autoFetch, data, fetchUserData])

  // Detect identity changes without hard reload and invalidate cached user snapshot.
  useEffect(() => {
    const nextSignature = getAuthSignature()
    if (authSignature && authSignature !== nextSignature) {
      unifiedUserAPI.clearCache()
      setData(null)
      setError(null)
      setLoading(true)
    }
    if (!authSignature || authSignature !== nextSignature) {
      setAuthSignature(nextSignature)
    }
  }, [pathname, getAuthSignature, authSignature])

  // Computed values for easy access
  const computed = data?.computed || {}

  return {
    // Data
    data,
    user: data,
    company: data?.employee_company_details,
    computed,

    // Status
    loading,
    error,
    isAuthenticated: !!data,
    hasCompany: computed.has_company || false,

    // Actions
    refresh: refreshData,
    clearCache,
    fetchUserData,

    // Quick access to common values
    displayName: computed.display_name || 'User',
    companyName: computed.company_name || 'NEXORA',
    logoUrl: computed.logo_url,
    profileImageUrl: computed.profile_image_url,
    designationTitle: computed.designation_title,
    faviconUrl: computed.favicon_url,
  }
}
