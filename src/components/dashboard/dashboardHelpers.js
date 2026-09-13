'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { formatNumber } from '@/utils/numberFormatter'

/**
 * Shared dashboard kit — theming, formatting and collapse state.
 *
 * Promoted out of `inventory-management/warehouse-management/components/dashboard`
 * once a second module (HRM loan / salary advance) needed the same tiles and
 * charts. Only the domain-neutral parts live here; the inventory helpers keep
 * their own deep-link builders, stock-status palette and 3-decimal money, and
 * re-export these.
 */

export const CHART_FONT_FAMILY = 'Outfit, Inter, sans-serif'

/**
 * One entrance animation for every chart in the app.
 *
 * ApexCharts animates by default, but each chart type defaults differently —
 * a donut springs, a bar slides, a line draws — so a dashboard built from four
 * of them reads as four unrelated widgets arriving at four different speeds.
 * Spread this into every `chart` block and they arrive as one page.
 *
 * `dynamicAnimation` is off: it re-animates on every data change, which on a
 * dashboard that silently refetches in the background means charts that twitch
 * at a reader who did not ask for anything. The first paint animates; a
 * refresh swaps the values in place.
 */
export const CHART_ANIMATION = {
  enabled: true,
  easing: 'easeinout',
  speed: 420,
  animateGradually: { enabled: true, delay: 60 },
  dynamicAnimation: { enabled: false },
}

/**
 * Money formatter factory. Decimal places are a domain decision, not a global
 * one — ERP inventory values stock in base units to 3dp, HRM pays salaries to
 * 2dp — so each caller builds the formatter it needs rather than inheriting
 * whichever module happened to be promoted first.
 */
export const moneyFormatter = (decimals = 2) => (value) =>
  formatNumber(Number(value || 0), {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })

/** Money at 2 decimals — the default for everything outside inventory. */
export const fmtAmount = moneyFormatter(2)

/** Compact number for axis labels / chart data labels (1.2k, 3.4M). */
export const fmtCompact = (value) =>
  new Intl.NumberFormat('en-US', { notation: 'compact', compactDisplay: 'short', maximumFractionDigits: 1 })
    .format(Number(value || 0))

/** Plain integer with grouping (counts). */
export const fmtInt = (value) =>
  new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Number(value || 0))

/** Quantity — up to 3 decimals, trimmed. */
export const fmtQty = (value) =>
  formatNumber(Number(value || 0), { minimumFractionDigits: 0, maximumFractionDigits: 3 })

/** Percentage with one decimal; `null`/`undefined` reads as unknown, not zero. */
export const fmtPercent = (value) =>
  value === null || value === undefined ? '—' : `${Number(value).toFixed(1)}%`

/**
 * Decimal hours as hours and minutes — `7.5` reads as `7h 30m`.
 *
 * Working time is stored as a decimal because that is what arithmetic wants, but
 * nobody schedules a shift in hundredths of an hour: "0.7h" makes a reader do the
 * conversion in their head, and "0.69h" looks like a rounding artefact rather than
 * the 41 minutes it is. Under an hour drops the leading `0h` entirely.
 *
 * `null`/`undefined` reads as unknown; a real zero reads as `0m`.
 */
export const fmtDuration = (value) => {
  if (value === null || value === undefined || value === '') return '—'
  const totalMinutes = Math.round(Number(value) * 60)
  if (!Number.isFinite(totalMinutes)) return '—'
  const sign = totalMinutes < 0 ? '-' : ''
  const abs = Math.abs(totalMinutes)
  const hours = Math.floor(abs / 60)
  const minutes = abs % 60
  if (!hours) return `${sign}${minutes}m`
  if (!minutes) return `${sign}${hours}h`
  return `${sign}${hours}h ${minutes}m`
}

/** Whole minutes as hours and minutes — the same rendering, from a minute count. */
export const fmtMinutes = (value) =>
  value === null || value === undefined ? '—' : fmtDuration(Number(value) / 60)

/**
 * Holds the last non-null value, so a widget keeps its content while the next
 * one loads.
 *
 * `useDashboardQuery` is stale-while-revalidate **per cache key**, which covers
 * a background refresh but not a filter change: a new range produces a key with
 * nothing behind it, so the query reports `loading` with no data and the widget
 * falls back to a spinner. On a section built from six charts that reads as the
 * whole page flashing every time somebody compares two months.
 *
 * The same trick `useDashboardManifest` uses for the tab list, generalised. The
 * trade-off is deliberate and is why `isStale` is returned: for a moment the
 * charts show the previous range under the new heading, so the caller marks the
 * section as updating rather than pretending the numbers are current.
 *
 * @returns {{value, isStale}}
 */
export const useLastGood = (value) => {
  const held = useRef(null)
  if (value !== null && value !== undefined) held.current = value
  return { value: value ?? held.current, isStale: (value === null || value === undefined) && held.current !== null }
}

/**
 * Tracks the active Bootstrap theme (light/dark) by observing `data-bs-theme`
 * on <html>. Every chart re-themes when the user toggles the mode.
 */
export const useThemeMode = () => {
  const [theme, setTheme] = useState('light')
  useEffect(() => {
    if (typeof window === 'undefined') return
    const getTheme = () => document.documentElement.getAttribute('data-bs-theme') || 'light'
    setTheme(getTheme())
    const observer = new MutationObserver(() => setTheme(getTheme()))
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-bs-theme'] })
    return () => observer.disconnect()
  }, [])
  return theme
}

/** Palette derived from the active theme — passed into chart configs and card shells. */
export const useChartTheme = () => {
  const theme = useThemeMode()
  const isDark = theme === 'dark'
  return {
    isDark,
    cardBg: isDark ? '#1C252E' : '#ffffff',
    textColor: isDark ? '#e2e8f0' : '#111827',
    labelColor: isDark ? '#94a3b8' : '#4b5563',
    gridColor: isDark ? 'rgba(255, 255, 255, 0.07)' : '#f3f4f6',
    borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#e5e7eb',
  }
}

/**
 * Which Bootstrap breakpoint band the viewport is in.
 *
 * Charts are the reason this exists. A chart's height is a pixel number handed
 * to ApexCharts -- there is no `height-md-*` class -- so a card written for a
 * desktop column keeps its 340px on a 375px phone, where it is most of the
 * viewport and shows thirty labels in the width of a thumb. Bootstrap's own
 * breakpoints are used verbatim so a chart resizes on the same line the grid
 * around it reflows on, rather than on a second set of numbers that drift.
 *
 * `matchMedia`, not a resize listener: it fires only when a boundary is
 * actually crossed, so scrolling on a phone (which changes innerHeight as the
 * URL bar hides) does not re-render every chart on the page.
 */
const BREAKPOINTS = [
  ['xxl', 1400], ['xl', 1200], ['lg', 992], ['md', 768], ['sm', 576],
]

export const useBreakpoint = () => {
  // 'xl' on the server and the first client paint: the desktop layout is the
  // one the markup is written for, so hydration matches and a narrow viewport
  // corrects itself on the effect rather than flashing the other way round.
  const [name, setName] = useState('xl')

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const queries = BREAKPOINTS.map(([key, min]) => [key, window.matchMedia(`(min-width: ${min}px)`)])
    const resolve = () => {
      const hit = queries.find(([, query]) => query.matches)
      setName(hit ? hit[0] : 'xs')
    }
    resolve()
    queries.forEach(([, query]) => query.addEventListener('change', resolve))
    return () => queries.forEach(([, query]) => query.removeEventListener('change', resolve))
  }, [])

  return name
}

/** True below Bootstrap's `md` (768px) — phones and small tablets in portrait. */
export const useIsNarrow = () => ['xs', 'sm'].includes(useBreakpoint())

/**
 * A chart height that shrinks with the viewport.
 *
 * Pass the desktop height; get back something a phone can hold beside the rest
 * of the page. The floor stops a small chart from collapsing to an unreadable
 * sliver, and the caller can raise it for a chart that genuinely needs the room.
 */
export const useChartHeight = (desktop, { narrow = null, floor = 170 } = {}) => {
  const breakpoint = useBreakpoint()
  if (['xs', 'sm'].includes(breakpoint)) {
    return Math.max(narrow ?? Math.round(desktop * 0.66), floor)
  }
  if (breakpoint === 'md') {
    return Math.max(Math.round(desktop * 0.85), floor)
  }
  return desktop
}

/**
 * Collapse state that survives navigation/reload via localStorage. Keeps heavy
 * dashboards from permanently burying the primary list — once a user sets their
 * preference it sticks. `defaultOpen` seeds first-ever render only.
 */
export const usePersistedCollapse = (storageKey, defaultOpen = true) => {
  const [open, setOpen] = useState(defaultOpen)
  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      const saved = window.localStorage.getItem(storageKey)
      if (saved !== null) setOpen(saved === '1')
    } catch { /* ignore storage errors */ }
  }, [storageKey])
  const toggle = useCallback(() => {
    setOpen((prev) => {
      const next = !prev
      try { window.localStorage.setItem(storageKey, next ? '1' : '0') } catch { /* ignore */ }
      return next
    })
  }, [storageKey])
  return [open, toggle]
}
