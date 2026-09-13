'use client'

import { useCallback, useMemo } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'

/**
 * The workspace's date range, held in the URL.
 *
 * In the URL rather than in `useState` for the same reason the shell keeps the
 * active tab there: a link to "my March" should be a link to my March, and F5
 * should not silently drop you back on the current month. It also means the
 * range survives a tab switch, which is a shallow URL patch and not a remount.
 *
 * Presets are computed from *today*, not stored, so a tab left open overnight
 * shows the new day rather than yesterday's window frozen at load time.
 *
 * `custom` is the escape hatch and is the only mode that writes explicit dates;
 * every preset writes just its key, so the URL stays readable and a preset
 * cannot go stale.
 */

export const PRESETS = [
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'This week' },
  { key: 'month', label: 'This month' },
  { key: 'last_month', label: 'Last month' },
  { key: 'quarter', label: 'Last 90 days' },
  { key: 'year', label: 'This year' },
]

/** Local-time `YYYY-MM-DD`. `toISOString` shifts the date across a timezone. */
export const iso = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

export const resolvePreset = (key, today = new Date()) => {
  const year = today.getFullYear()
  const month = today.getMonth()

  switch (key) {
    case 'today':
      return { from: iso(today), to: iso(today) }
    case 'week': {
      // Monday-first, matching the calendar grid elsewhere in the workspace.
      const offset = (today.getDay() + 6) % 7
      const monday = new Date(year, month, today.getDate() - offset)
      return { from: iso(monday), to: iso(today) }
    }
    case 'last_month': {
      const start = new Date(year, month - 1, 1)
      const end = new Date(year, month, 0)
      return { from: iso(start), to: iso(end) }
    }
    case 'quarter': {
      const start = new Date(year, month, today.getDate() - 89)
      return { from: iso(start), to: iso(today) }
    }
    case 'year':
      return { from: iso(new Date(year, 0, 1)), to: iso(today) }
    case 'month':
    default:
      return { from: iso(new Date(year, month, 1)), to: iso(today) }
  }
}

/**
 * @param {string} [defaultPreset]
 * @returns {{preset, from, to, label, isCustom, setPreset, setCustom}}
 */
export function useRangeFilter(defaultPreset = 'month') {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const preset = searchParams.get('range') || defaultPreset
  const urlFrom = searchParams.get('from') || ''
  const urlTo = searchParams.get('to') || ''

  const patch = useCallback((changes) => {
    const next = new URLSearchParams(searchParams.toString())
    Object.entries(changes).forEach(([name, value]) => {
      if (value === '' || value === null || value === undefined) next.delete(name)
      else next.set(name, String(value))
    })
    // `scroll: false`: changing a range is not a navigation, and yanking the
    // viewport to the top every time somebody compares two months is the
    // behaviour the shell exists to avoid.
    router.replace(`${pathname}?${next.toString()}`, { scroll: false })
  }, [router, pathname, searchParams])

  const isCustom = preset === 'custom'

  const range = useMemo(() => {
    if (isCustom && urlFrom && urlTo) return { from: urlFrom, to: urlTo }
    return resolvePreset(preset)
  }, [isCustom, preset, urlFrom, urlTo])

  const label = useMemo(() => {
    if (isCustom) return `${range.from} to ${range.to}`
    return PRESETS.find((entry) => entry.key === preset)?.label || 'This month'
  }, [isCustom, preset, range])

  const setPreset = useCallback((key) => {
    if (key === 'custom') {
      // Seed the custom inputs from whatever is on screen, so switching to
      // Custom does not blank the range and refetch nothing.
      patch({ range: 'custom', from: range.from, to: range.to })
      return
    }
    patch({ range: key, from: '', to: '' })
  }, [patch, range])

  const setCustom = useCallback((from, to) => {
    // Swapped ends are a slip, not an error worth a message.
    const [low, high] = from && to && from > to ? [to, from] : [from, to]
    patch({ range: 'custom', from: low, to: high })
  }, [patch])

  return { preset, isCustom, from: range.from, to: range.to, label, setPreset, setCustom }
}

export default useRangeFilter
