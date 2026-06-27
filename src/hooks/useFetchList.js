'use client'

import { useState, useCallback } from 'react'
import { EMPTY_PAGINATION } from '@/utils/pagination'
import { showToast } from '@/utils/toast'

/**
 * Custom hook to manage fetching paginated list data.
 *
 * @param {Function} fetchApiFn - The API function to call (e.g. `api.list(companyId, size, pageNum, activeFilters)`)
 * @param {Object} [options]
 * @param {string} [options.errorMessage='Failed to fetch records.'] - Fallback toast message in case of error
 * @param {Function} [options.onError] - Custom error handler callback. If not provided, it falls back to showToast.
 * @param {Function} [options.mapData] - Custom data mapper: (apiResponse) => Array
 * @param {Function} [options.mapPagination] - Custom pagination mapper: (apiResponse, pageNum) => Object
 */
export function useFetchList(fetchApiFn, options = {}) {
  const {
    errorMessage = 'Failed to fetch records.',
    onError,
    mapData = (data) => data?.results || [],
    mapPagination = (data, pageNum) => ({
      currentPage: data?.pagination?.current_page ?? 1,
      totalPage: data?.pagination?.total_pages ?? 1,
      previousPage: data?.pagination?.has_previous ? pageNum - 1 : null,
      nextPage: data?.pagination?.has_next ? pageNum + 1 : null,
      totalRecords: data?.pagination?.total_count ?? 0,
    }),
  } = options

  const [dataList, setDataList] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [loading, setLoading] = useState(false)

  const fetchList = useCallback(
    async (companyId, pageNum, size, activeFilters) => {
      if (!companyId) {
        setDataList([])
        setPagination(EMPTY_PAGINATION)
        return
      }
      setLoading(true)
      try {
        const data = await fetchApiFn(companyId, size, pageNum, activeFilters)
        setDataList(mapData(data))
        setPagination(mapPagination(data, pageNum))
      } catch (err) {
        if (onError) {
          onError(err)
        } else {
          showToast(err.message || errorMessage, 'danger')
        }
      } finally {
        setLoading(false)
      }
    },
    [fetchApiFn, errorMessage, onError, mapData, mapPagination]
  )

  return {
    dataList,
    setDataList,
    pagination,
    setPagination,
    loading,
    setLoading,
    fetchList,
  }
}

export default useFetchList
