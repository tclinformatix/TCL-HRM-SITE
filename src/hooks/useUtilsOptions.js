'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { pageResults } from '@/utils/utilsFetcher'

const toOption = (row, valueKey, labelKey) => {
  const value = typeof valueKey === 'function' ? valueKey(row) : row?.[valueKey]
  const label = typeof labelKey === 'function' ? labelKey(row) : row?.[labelKey]
  return { ...row, value: String(value ?? ''), label: String(label ?? '') }
}

/**
 * One paginated, server-searchable dropdown fed by a MetadataBuilder `utils` key.
 *
 * Page 1 is loaded whenever `params` change (and `enabled` is true), so `options`
 * can still be used for `.find()` label lookups. Spread `dropdownProps` on a
 * UniversalSearchableDropdown to get server search + "load more".
 *
 * @param {Function} fetchUtils  - API fn taking a params object (e.g. itemApi.getUtils)
 * @param {string}   key         - response key, also the `?<key>=true` flag by default
 * @param {Object}   opts
 * @param {Object}   [opts.params]       - extra query params (company_id, warehouse_id, …)
 * @param {boolean}  [opts.enabled=true] - skip loading while a dependency is missing
 * @param {string|Function} [opts.valueKey='id']
 * @param {string|Function} [opts.labelKey='name']
 * @param {string}   [opts.flag=key]
 * @param {string}   [opts.searchParam=`${key}_search`]
 * @param {string}   [opts.pageParam=`${key}_page`]
 * @param {boolean}  [opts.eager=true]   - load page 1 up front (false: only when the dropdown opens)
 */
export default function useUtilsOptions(fetchUtils, key, opts = {}) {
  const {
    params = {},
    enabled = true,
    valueKey = 'id',
    labelKey = 'name',
    flag = key,
    searchParam = `${key}_search`,
    pageParam = `${key}_page`,
    eager = true,
  } = opts

  const paramsKey = JSON.stringify(params)
  const fetchRef = useRef(fetchUtils)
  fetchRef.current = fetchUtils
  const mapRef = useRef({ valueKey, labelKey })
  mapRef.current = { valueKey, labelKey }

  const [rows, setRows] = useState([])
  const [count, setCount] = useState(0)
  const [nextUrl, setNextUrl] = useState(null)
  const [loading, setLoading] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const reload = useCallback(() => setReloadKey((k) => k + 1), [])
  const seen = useRef(new Map())

  const remember = useCallback((list) => {
    list.forEach((o) => seen.current.set(o.value, o))
    return list
  }, [])

  const request = useCallback(
    async (search = '', page = 1) => {
      const res = await fetchRef.current({
        [flag]: 'true',
        ...JSON.parse(paramsKey),
        ...(search ? { [searchParam]: search } : {}),
        [pageParam]: page,
      })
      const block = res?.[key]
      const { valueKey: vk, labelKey: lk } = mapRef.current
      return {
        results: remember(pageResults(block).map((r) => toOption(r, vk, lk))),
        next: block?.next || null,
        count: block?.count ?? 0,
      }
    },
    [flag, key, pageParam, paramsKey, remember, searchParam],
  )

  useEffect(() => {
    let active = true
    if (!enabled || !eager) {
      setRows([])
      setCount(0)
      setNextUrl(null)
      return undefined
    }
    setLoading(true)
    request('', 1)
      .then((res) => {
        if (!active) return
        setRows(res.results)
        setCount(res.count)
        setNextUrl(res.next)
      })
      .catch(() => {
        if (active) {
          setRows([])
          setNextUrl(null)
        }
      })
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [enabled, eager, request, reloadKey])

  const fetchOptions = useCallback(
    async (search = '', page = 1) => {
      if (!enabled) return { results: [], next: null }
      return request(search, page)
    },
    [enabled, request],
  )

  const labelOf = useCallback((value) => seen.current.get(String(value ?? ''))?.label || '', [])
  const optionOf = useCallback((value) => seen.current.get(String(value ?? '')) || null, [])

  const dropdownProps = useMemo(
    () => ({
      options: rows,
      fetchOptions,
      hasMore: Boolean(nextUrl),
      nextUrl,
    }),
    [rows, fetchOptions, nextUrl],
  )

  return {
    options: rows,
    count,
    loading,
    fetchOptions,
    hasMore: Boolean(nextUrl),
    nextUrl,
    labelOf,
    optionOf,
    reload,
    dropdownProps,
  }
}
