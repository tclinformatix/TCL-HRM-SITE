'use client'

// @deprecated planning-forecasting internal only. New modules must use @/core (useCrudList, GlobalDropdown, useUrlFilter).

import { useState, useCallback, useRef, useEffect } from 'react'
import { EMPTY_PAGINATION } from '@/utils/pagination'
import { showToast } from '@/utils/toast'

/**
 * Custom hook to manage fetching paginated list data.
 *
 * @param {Function} fetchApiFn - The API function to call (e.g. `api.list(companyId, size, pageNum, activeFilters)`)
 * @param {Object} [options]
 * @param {string} [options.errorMessage='Failed to fetch records.'] - Fallback toast message in case of error
 * @param {Function} [options.onError] - Custom error handler callback.
 * @param {Function} [options.mapData] - Custom data mapper: (apiResponse) => Array
 * @param {Function} [options.mapPagination] - Custom pagination mapper: (apiResponse, pageNum) => Object
 * 
 * // Auto-fetch options:
 * @param {string} [options.companyId] - Active company ID to trigger auto-fetch
 * @param {number} [options.page] - Current page number to trigger auto-fetch
 * @param {number} [options.pageSize] - Current page size to trigger auto-fetch
 * @param {Object} [options.filters] - Active filters object to trigger auto-fetch
 * @param {boolean} [options.passAsObject=false] - Whether to pass parameters to fetchApiFn as a single object
 * @param {boolean} [options.autoFetch=true] - Whether to automatically trigger fetch on param change
 */
export function useFetchList(fetchApiFn, options = {}) {
  const {
    errorMessage = 'Failed to fetch records.',
    onError,
    mapData = (data) => Array.isArray(data) ? data : (data?.results || []),
    mapPagination = (data, pageNum) => {
      if (Array.isArray(data)) {
        return {
          currentPage: 1,
          totalPage: 1,
          previousPage: null,
          nextPage: null,
          totalRecords: data.length,
        }
      }
      if (data && ('current_page' in data || 'count' in data)) {
        return {
          currentPage: data.current_page ?? 1,
          totalPage: data.total_pages ?? 1,
          previousPage: data.previous,
          nextPage: data.next,
          totalRecords: data.count ?? 0,
        }
      }
      return {
        currentPage: data?.pagination?.current_page ?? 1,
        totalPage: data?.pagination?.total_pages ?? 1,
        previousPage: data?.pagination?.has_previous ? pageNum - 1 : null,
        nextPage: data?.pagination?.has_next ? pageNum + 1 : null,
        totalRecords: data?.pagination?.total_count ?? 0,
      }
    },
    // Auto-fetch options
    companyId,
    page,
    pageSize,
    filters,
    passAsObject = false,
    autoFetch = true,
    requireCompany = true,
  } = options

  // Use refs to make references 100% stable and avoid infinite rendering loops
  const fetchApiFnRef = useRef(fetchApiFn)
  fetchApiFnRef.current = fetchApiFn

  const onErrorRef = useRef(onError)
  onErrorRef.current = onError

  const mapDataRef = useRef(mapData)
  mapDataRef.current = mapData

  const mapPaginationRef = useRef(mapPagination)
  mapPaginationRef.current = mapPagination

  const errorMessageRef = useRef(errorMessage)
  errorMessageRef.current = errorMessage

  const companyIdRef = useRef(companyId)
  companyIdRef.current = companyId

  const pageRef = useRef(page)
  pageRef.current = page

  const pageSizeRef = useRef(pageSize)
  pageSizeRef.current = pageSize

  const filtersRef = useRef(filters)
  filtersRef.current = filters

  const [dataList, setDataList] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [loading, setLoading] = useState(false)
  const [apiError, setApiError] = useState(null)
  const requestIdRef = useRef(0)

  const fetchList = useCallback(
    async (targetCompanyId, pageNum, size, activeFilters) => {
      const resolvedCompanyId = targetCompanyId || companyIdRef.current
      const resolvedPage = pageNum !== undefined ? pageNum : pageRef.current
      const resolvedSize = size !== undefined ? size : pageSizeRef.current
      const resolvedFilters = activeFilters !== undefined ? activeFilters : (filtersRef.current || {})

      if (requireCompany && (!resolvedCompanyId || resolvedCompanyId === 'undefined')) {
        setDataList([])
        setPagination(EMPTY_PAGINATION)
        return
      }

      const currentRequestId = ++requestIdRef.current
      setLoading(true)
      try {
        let data
        if (passAsObject) {
          const payload = {
            page: resolvedPage,
            pageSize: resolvedSize,
            ...resolvedFilters,
          }
          if (requireCompany && resolvedCompanyId) {
            payload.companyId = resolvedCompanyId
          }
          data = await fetchApiFnRef.current(payload)
        } else {
          data = await fetchApiFnRef.current(resolvedCompanyId, resolvedSize, resolvedPage, resolvedFilters)
        }
        if (currentRequestId !== requestIdRef.current) return
        setDataList(mapDataRef.current(data))
        setPagination(mapPaginationRef.current(data, resolvedPage))
      } catch (err) {
        if (currentRequestId !== requestIdRef.current) return
        if (onErrorRef.current) {
          onErrorRef.current(err)
        } else {
          if (err.status === 404 || err.status === 500) {
            setApiError(err)
          } else {
            showToast(err.message || errorMessageRef.current, 'danger')
          }
        }
      } finally {
        if (currentRequestId === requestIdRef.current) {
          setLoading(false)
        }
      }
    },
    [passAsObject, requireCompany]
  )

  const filtersStr = JSON.stringify(filters || {})

  useEffect(() => {
    const canFetch = requireCompany
      ? (companyId && page !== undefined && pageSize !== undefined && autoFetch)
      : (page !== undefined && pageSize !== undefined && autoFetch)

    if (canFetch) {
      const parsedFilters = filtersStr ? JSON.parse(filtersStr) : {}
      fetchList(companyId, page, pageSize, parsedFilters)
    }
  }, [companyId, page, pageSize, filtersStr, autoFetch, requireCompany, fetchList])

  return {
    dataList,
    setDataList,
    pagination,
    setPagination,
    loading,
    setLoading,
    apiError,
    setApiError,
    fetchList,
  }
}

export default useFetchList
