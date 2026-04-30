import { useCallback } from 'react'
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
const useUrlFilter = () => {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  return useCallback(
    (keyOrUpdates, valueOrAlwaysDelete, stateSetter) => {
      const params = new URLSearchParams(searchParams.toString())

      if (typeof keyOrUpdates === 'string') {
        // ── Single-param mode ──────────────────────────────────────────────
        const key = keyOrUpdates
        const value = valueOrAlwaysDelete
        if (stateSetter) stateSetter(value)
        if (value) params.set(key, value)
        else params.delete(key)
      } else {
        // ── Multi-param mode ───────────────────────────────────────────────
        const updates = keyOrUpdates // { key: value, ... }
        const alwaysDelete = Array.isArray(valueOrAlwaysDelete) ? valueOrAlwaysDelete : []

        Object.entries(updates).forEach(([key, value]) => {
          if (value) params.set(key, value)
          else params.delete(key)
        })

        alwaysDelete.forEach((key) => params.delete(key))
      }

      router.replace(`${pathname}?${params.toString()}`)
    },
    [pathname, router, searchParams],
  )
}

export default useUrlFilter
