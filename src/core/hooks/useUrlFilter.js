import { useCallback, useEffect, useRef, startTransition } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'

/**
 * Returns a stable `patchUrl` function for declaratively updating URL search params.
 *
 * Supports two call signatures:
 *
 * ─── 1. Single-param mode (simple filter change) ─────────────────────────────
 *   patchUrl('status', value, [stateSetter])
 *   - Sets `status=value` if value is truthy, deletes it otherwise.
 *   - Optionally calls stateSetter(value) before replacing the URL.
 *
 * ─── 2. Multi-param mode (complex filter change) ─────────────────────────────
 *   patchUrl({ category: value }, ['sub_category'])
 *   - First arg: object of { paramKey: value } pairs.
 *       - Truthy value  → params.set(key, value)
 *       - Falsy value   → params.delete(key)
 *   - Second arg (optional): array of param keys to always delete.
 *
 * @example — single param
 *   const patchUrl = useUrlFilter()
 *   const handleStatusChange = (v) => patchUrl('status', v, setStatus)
 *
 * @example — multi param (category resets sub_category)
 *   const patchUrl = useUrlFilter()
 *   const handleCategoryChange = (value) => {
 *     setCategory(value)
 *     setSubCategory('')
 *     patchUrl({ category: value }, ['sub_category'])
 *     loadUtils(company, value)
 *   }
 *
 * @example — reset all filters
 *   patchUrl({}, ['category', 'sub_category', 'status', 'project_code'])
 */
const useUrlFilter = (defaultOptions = {}) => {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const searchParamsRef = useRef(searchParams)

  useEffect(() => {
    searchParamsRef.current = searchParams
  }, [searchParams])

  return useCallback(
    (keyOrUpdates, valueOrAlwaysDelete, stateSetterOrOptions, maybeOptions) => {
      const params = new URLSearchParams(searchParamsRef.current.toString())
      let isPush = defaultOptions.push || false
      let stateSetter = null

      if (typeof stateSetterOrOptions === 'function') {
        stateSetter = stateSetterOrOptions
      } else if (typeof stateSetterOrOptions === 'object' && stateSetterOrOptions !== null) {
        if (stateSetterOrOptions.push !== undefined) isPush = Boolean(stateSetterOrOptions.push)
      }

      if (typeof maybeOptions === 'object' && maybeOptions !== null) {
        if (maybeOptions.push !== undefined) isPush = Boolean(maybeOptions.push)
      }

      if (typeof keyOrUpdates === 'string') {
        const key = keyOrUpdates
        const value = valueOrAlwaysDelete
        if (stateSetter) stateSetter(value)
        if (value) params.set(key, value)
        else params.delete(key)
      } else {
        const updates = keyOrUpdates
        const alwaysDelete = Array.isArray(valueOrAlwaysDelete) ? valueOrAlwaysDelete : []

        Object.entries(updates).forEach(([key, value]) => {
          if (value) params.set(key, value)
          else params.delete(key)
        })

        alwaysDelete.forEach((key) => params.delete(key))
      }

      const queryString = params.toString()
      const targetUrl = queryString ? `${pathname}?${queryString}` : pathname

      // Use router.push when history is desired, or router.replace wrapped in startTransition
      startTransition(() => {
        if (isPush) {
          router.push(targetUrl, { scroll: false })
        } else {
          router.replace(targetUrl, { scroll: false })
        }
      })
    },
    [pathname, router, defaultOptions.push],
  )
}

export default useUrlFilter
