'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { EMPTY_PAGINATION } from '@/utils/pagination'

/** DRF `Pagination` response → the shape `SmartTableSection` / `PaginationBar` read. */
export const paginationOf = (data) => ({
  currentPage: data?.current_page ?? 1,
  totalPage: data?.total_pages ?? 1,
  previousPage: data?.previous ?? null,
  nextPage: data?.next ?? null,
  totalRecords: data?.count ?? 0,
})

/**
 * One server-paged, server-searched list held in component state rather than the URL.
 *
 * `useFetchList` + `useDependencyDropdowns` keep a page's single list in the URL. A page
 * with several lists — one per tab — cannot share one `page` and `search` parameter, so
 * each list here keeps its own. Typing is debounced, and a change of search or `params`
 * goes back to page 1; a slower answer to an older request never overwrites a newer one.
 *
 *     const list = useServerList(
 *       (query) => api.records(runId, query),
 *       { params: { state: 'payable', location_id: locationId } },
 *     )
 *     <SmartTableSection data={list.rows} pagination={list.pagination} ... {...list.tableProps} />
 *
 * `fetchPage(query)` receives `{ page, page_size, search, ...params }` and returns the
 * paginated response; `raw` keeps it whole, for anything the endpoint adds (`counts`).
 */
const useServerList = (fetchPage, {
  params = {},
  pageSize: initialPageSize = 20,
  enabled = true,
  delay = 350,
  onError,
} = {}) => {
  const [search, setSearch] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(initialPageSize)
  const [raw, setRaw] = useState(null)
  const [loading, setLoading] = useState(false)

  const fetchRef = useRef(fetchPage)
  fetchRef.current = fetchPage
  const onErrorRef = useRef(onError)
  onErrorRef.current = onError
  const requestRef = useRef(0)

  const paramsKey = JSON.stringify(params)

  useEffect(() => {
    const timer = setTimeout(() => setAppliedSearch(search.trim()), delay)
    return () => clearTimeout(timer)
  }, [search, delay])

  // A new question starts at its first page.
  useEffect(() => { setPage(1) }, [appliedSearch, paramsKey, pageSize])

  const load = useCallback(async () => {
    if (!enabled) return
    const requestId = ++requestRef.current
    setLoading(true)
    try {
      const data = await fetchRef.current({
        page, page_size: pageSize, search: appliedSearch, ...JSON.parse(paramsKey),
      })
      if (requestId === requestRef.current) setRaw(data)
    } catch (err) {
      if (requestId !== requestRef.current) return
      setRaw(null)
      onErrorRef.current?.(err)
    } finally {
      if (requestId === requestRef.current) setLoading(false)
    }
  }, [enabled, page, pageSize, appliedSearch, paramsKey])

  useEffect(() => { load() }, [load])

  return {
    rows: raw?.results || [],
    raw,
    pagination: raw ? paginationOf(raw) : EMPTY_PAGINATION,
    loading,
    search,
    setSearch,
    /** The search the current rows answer — `search` after the debounce. */
    appliedSearch,
    page,
    setPage,
    pageSize,
    setPageSize,
    reload: load,
    /** Spread into `SmartTableSection` for the search box and the pager. */
    tableProps: {
      searchText: search,
      onSearchChange: setSearch,
      pageSize,
      onPageSizeChange: setPageSize,
      onPageChange: setPage,
      tableLoading: loading,
    },
  }
}

export default useServerList
