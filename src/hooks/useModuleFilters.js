'use client'

// @deprecated planning-forecasting internal only. New modules must use @/core (useCrudList, GlobalDropdown, useUrlFilter).

import { useState, useCallback, useMemo } from 'react'
import { useSearchParams } from 'next/navigation'
import { toPositiveInt } from '@/utils/query'
import useUrlFilter from '@/hooks/useUrlFilter'
import useDebounceSearchSync from '@/hooks/useDebounceSearchSync'
import useUrlParamSync from '@/hooks/useUrlParamSync'

/**
 * Custom hook to encapsulate boilerplate filter state and URL synchronization.
 *
 * @param {Object} options
 * @param {string} options.selectedCompany - The active selected company state
 * @param {Function} options.setSelectedCompany - State setter function for the active company
 * @param {Array<string>} [options.filterKeys=[]] - List of custom parameter keys to reset (e.g. status, warehouse, project)
 * @param {string} [options.urlCompanyKey='company'] - Query parameter key for company
 * @param {number} [options.defaultPageSize=10] - Fallback page size
 */
export function useModuleFilters(options = {}) {
  const {
    selectedCompany,
    setSelectedCompany = () => {},
    filterKeys = [],
    urlCompanyKey = 'company',
    defaultPageSize = 10,
  } = options

  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  // 1. Manage search input state initialized from URL
  const [searchText, setSearchText] = useState(() => searchParams.get('search') || '')

  // 2. Debounce search state to URL
  useDebounceSearchSync(searchText, patchUrl)

  // 3. Bidirectionally sync company state with URL query parameter
  useUrlParamSync(selectedCompany, setSelectedCompany, patchUrl, urlCompanyKey)

  // 4. Extract standard pagination state from URL
  const pageNo = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), defaultPageSize), [searchParams, defaultPageSize])

  const filterKeysStr = JSON.stringify(filterKeys)

  // 5. Automatically extract active filters from searchParams
  const activeFilters = useMemo(() => {
    const filters = {}
    const keys = JSON.parse(filterKeysStr)
    keys.forEach((key) => {
      const val = searchParams.get(key)
      if (val) {
        filters[key] = val
      }
    })
    const searchVal = searchParams.get('search')
    if (searchVal) {
      filters.search = searchVal
    }
    return filters
  }, [searchParams, filterKeysStr])

  // 6. Automatically compute active custom filter count
  const activeFilterCount = useMemo(() => {
    const keys = JSON.parse(filterKeysStr)
    return keys.filter((key) => !!searchParams.get(key)).length
  }, [searchParams, filterKeysStr])

  // All parameter keys to reset or clear (excludes company, includes custom filters, search, and page)
  const resetKeys = [
    ...filterKeys,
    'search',
    'page',
  ]

  const handleFilterChange = useCallback(
    (key, value) => {
      patchUrl({
 [key]: value,
page: '1' 
})
    },
    [patchUrl]
  )

  const handleClearFilters = useCallback(() => {
    setSearchText('')
    patchUrl({}, resetKeys)
  }, [patchUrl, resetKeys])

  const handleCompanyChange = useCallback(
    (value) => {
      setSelectedCompany(value)
      setSearchText('')
      patchUrl({ [urlCompanyKey]: value }, resetKeys)
    },
    [setSelectedCompany, patchUrl, urlCompanyKey, resetKeys]
  )

  const handlePageChange = useCallback(
    (p) => {
      patchUrl({ page: String(p) })
    },
    [patchUrl]
  )

  const handlePageSizeChange = useCallback(
    (size) => {
      patchUrl({
 page_size: String(size),
page: '1' 
})
    },
    [patchUrl]
  )

  return {
    pageNo,
    pageSize,
    searchText,
    setSearchText,
    patchUrl,
    activeFilters,
    activeFilterCount,
    handleFilterChange,
    handleClearFilters,
    handleCompanyChange,
    handlePageChange,
    handlePageSizeChange,
  }
}

export default useModuleFilters
